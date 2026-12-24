using System.Net;
using System.Net.Http.Headers;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Data;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Auth;

public sealed class SessionTests(SparksApiFactory factory)
{
    private const string MePath = "/api/v1/auth/me";

    private static readonly JwtOptions Jwt = new();

    private static readonly TimeSpan PastTheGrace = Jwt.RotationGracePeriod + TimeSpan.FromSeconds(1);

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task The_access_token_also_works_as_a_bearer_token()
    {
        var signedUp = await factory.CreateClient().SignUpAsync(AuthHelpers.NewAccount(), Ct);
        var client = factory.CreateCookielessClient();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", signedUp.CookieValue(AuthCookies.AccessToken));

        var response = await client.GetAsync(MePath, Ct);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_tampered_access_token_is_rejected()
    {
        var signedUp = await factory.CreateClient().SignUpAsync(AuthHelpers.NewAccount(), Ct);
        var token = signedUp.CookieValue(AuthCookies.AccessToken);
        var tampered = token[..^2] + (token[^2] == 'A' ? "B" : "A") + token[^1];
        var client = factory.CreateCookielessClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", tampered);

        var response = await client.GetAsync(MePath, Ct);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task An_expired_access_token_is_rejected_until_the_session_refreshes()
    {
        var clock = new FakeTimeProvider(DateTimeOffset.UtcNow);
        using var api = WithClock(clock);
        var client = api.CreateClient();
        await client.SignUpAsync(AuthHelpers.NewAccount(), Ct);

        clock.Advance(Jwt.AccessTokenLifetime + TimeSpan.FromSeconds(1));
        var expired = await client.GetAsync(MePath, Ct);
        var refresh = await client.PostAsync("/api/v1/auth/refresh", content: null, Ct);
        var afterRefresh = await client.GetAsync(MePath, Ct);

        expired.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        refresh.StatusCode.Should().Be(HttpStatusCode.OK);
        afterRefresh.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Refreshing_replaces_the_refresh_token()
    {
        var client = factory.CreateCookielessClient();
        var first = (await client.SignUpAsync(AuthHelpers.NewAccount(), Ct)).CookieValue(AuthCookies.RefreshToken);

        var refreshed = await client.RefreshWithAsync(first, Ct);
        var second = refreshed.CookieValue(AuthCookies.RefreshToken);
        var firstAgain = await client.RefreshWithAsync(first, Ct);

        refreshed.StatusCode.Should().Be(HttpStatusCode.OK);
        second.Should().NotBe(first);
        // Moments after rotation the old token has only lost a race. The newer refresh cookie stays.
        firstAgain.StatusCode.Should().Be(HttpStatusCode.OK);
        firstAgain.SetCookie(AuthCookies.AccessToken).Should().NotBeNull();
        firstAgain.SetCookie(AuthCookies.RefreshToken).Should().BeNull();
        (await client.RefreshWithAsync(second, Ct)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Concurrent_refreshes_with_one_token_rotate_it_once_and_all_stay_signed_in()
    {
        var client = factory.CreateCookielessClient();
        var token = (await client.SignUpAsync(AuthHelpers.NewAccount(), Ct)).CookieValue(AuthCookies.RefreshToken);

        var responses = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => client.RefreshWithAsync(token, Ct)));

        responses.Should().OnlyContain(response => response.StatusCode == HttpStatusCode.OK);
        responses.Should().OnlyContain(response => response.SetCookie(AuthCookies.AccessToken) != null);
        var winner = responses.Single(response => response.SetCookie(AuthCookies.RefreshToken) != null);
        var next = await client.RefreshWithAsync(winner.CookieValue(AuthCookies.RefreshToken), Ct);
        next.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Replaying_a_long_rotated_refresh_token_ends_every_session_of_the_user()
    {
        var clock = new FakeTimeProvider(DateTimeOffset.UtcNow);
        using var api = WithClock(clock);
        var client = api.CreateCookielessClient();
        var account = AuthHelpers.NewAccount();
        var stolen = (await client.SignUpAsync(account, Ct)).CookieValue(AuthCookies.RefreshToken);
        var otherDevice = (await client.LogInAsync(account.Email, AuthHelpers.Password, Ct))
            .CookieValue(AuthCookies.RefreshToken);
        var rotated = (await client.RefreshWithAsync(stolen, Ct)).CookieValue(AuthCookies.RefreshToken);
        var current = (await client.RefreshWithAsync(rotated, Ct)).CookieValue(AuthCookies.RefreshToken);

        clock.Advance(PastTheGrace);
        var replay = await client.RefreshWithAsync(stolen, Ct);

        replay.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.RefreshWithAsync(current, Ct)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.RefreshWithAsync(otherDevice, Ct)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task A_refresh_whose_reply_was_lost_can_be_asked_for_again()
    {
        var clock = new FakeTimeProvider(DateTimeOffset.UtcNow);
        using var api = WithClock(clock);
        var client = api.CreateCookielessClient();
        var token = (await client.SignUpAsync(AuthHelpers.NewAccount(), Ct)).CookieValue(AuthCookies.RefreshToken);
        await client.RefreshWithAsync(token, Ct);

        clock.Advance(PastTheGrace);
        var again = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => client.RefreshWithAsync(token, Ct)));

        again.Should().OnlyContain(response => response.StatusCode == HttpStatusCode.OK);
        var next = again.Single(response => response.SetCookie(AuthCookies.RefreshToken) != null)
            .CookieValue(AuthCookies.RefreshToken);
        clock.Advance(PastTheGrace);
        (await client.RefreshWithAsync(next, Ct)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Signing_out_ends_the_session_and_clears_the_cookies()
    {
        var client = factory.CreateCookielessClient();
        var token = (await client.SignUpAsync(AuthHelpers.NewAccount(), Ct)).CookieValue(AuthCookies.RefreshToken);

        var response = await LogOutWithAsync(client, token);

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        foreach (var name in new[] { AuthCookies.AccessToken, AuthCookies.RefreshToken })
        {
            response.SetCookie(name)!.Expires.Should().BeBefore(DateTimeOffset.UtcNow);
        }

        (await client.RefreshWithAsync(token, Ct)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task An_access_token_stops_working_as_soon_as_its_session_signs_out()
    {
        var client = factory.CreateCookielessClient();
        var signUp = await client.SignUpAsync(AuthHelpers.NewAccount(), Ct);
        var (access, refresh) = (signUp.CookieValue(AuthCookies.AccessToken), signUp.CookieValue(AuthCookies.RefreshToken));

        (await MeWithAsync(client, access)).StatusCode.Should().Be(HttpStatusCode.OK);
        await LogOutWithAsync(client, refresh);

        (await MeWithAsync(client, access)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        // Still so once the API has restarted.
        await using var restarted = WithClock(TimeProvider.System);
        (await MeWithAsync(restarted.CreateCookielessClient(), access)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task A_failed_refresh_clears_the_cookies()
    {
        var response = await factory.CreateCookielessClient().RefreshWithAsync("not-a-real-token", Ct);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        response.SetCookie(AuthCookies.RefreshToken)!.Expires.Should().BeBefore(DateTimeOffset.UtcNow);
    }

    [Fact]
    public async Task The_daily_cleanup_keeps_a_session_in_use_and_drops_the_rest()
    {
        var expiry = DateTimeOffset.UtcNow + Jwt.RefreshTokenLifetime;
        await using var api = await factory.WithDatabaseAsync("SparksPurge", Ct);
        await using var dayBefore = WithClock(new FakeTimeProvider(expiry - TimeSpan.FromDays(1)), api);
        await using var dayAfter = WithClock(new FakeTimeProvider(expiry + TimeSpan.FromDays(1)), api);
        var client = api.CreateCookielessClient();
        var account = AuthHelpers.NewAccount();
        var first = (await client.SignUpAsync(account, Ct)).CookieValue(AuthCookies.RefreshToken);
        var signedOut = await client.LogInAsync(account.Email, AuthHelpers.Password, Ct);
        await LogOutWithAsync(client, signedOut.CookieValue(AuthCookies.RefreshToken));
        await client.LogInAsync(account.Email, AuthHelpers.Password, Ct);
        var current = (await dayBefore.CreateCookielessClient().RefreshWithAsync(first, Ct))
            .CookieValue(AuthCookies.RefreshToken);

        await using var scope = dayAfter.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<AuthService>().PurgeAsync(Ct);

        var db = scope.ServiceProvider.GetRequiredService<SparksDbContext>();
        (await db.Sessions.CountAsync(Ct)).Should().Be(1);
        (await db.RefreshTokens.Select(token => token.TokenHash).ToListAsync(Ct))
            .Should().Equal(TokenService.Hash(current));
        (await dayAfter.CreateCookielessClient().RefreshWithAsync(current, Ct)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    private static Task<HttpResponseMessage> LogOutWithAsync(HttpClient client, string refreshToken)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/logout");
        request.Headers.Add("Cookie", $"{AuthCookies.RefreshToken}={refreshToken}");
        return client.SendAsync(request, Ct);
    }

    private static Task<HttpResponseMessage> MeWithAsync(HttpClient client, string accessToken)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, MePath);
        request.Headers.Authorization = new("Bearer", accessToken);
        return client.SendAsync(request, Ct);
    }

    private WebApplicationFactory<Program> WithClock(TimeProvider clock, WebApplicationFactory<Program>? api = null) =>
        (api ?? factory).WithWebHostBuilder(builder =>
            builder.ConfigureTestServices(services => services.AddSingleton(clock)));
}
