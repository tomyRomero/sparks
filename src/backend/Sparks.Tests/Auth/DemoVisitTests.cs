using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;
using Sparks.Api.Auth.Models;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Models;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Models;
using Sparks.Api.Seeding;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Auth;

public sealed class DemoVisitTests(SparksApiFactory factory)
{
    private const string DemoPath = "/api/v1/auth/demo";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_visitor_can_try_the_demo_only_where_its_turned_on_and_seeded()
    {
        await using var off = await factory.WithDatabaseAsync("SparksDemo", Ct);
        await using var api = Open(off);
        var visitor = api.CreateClient();

        // Turned on, but there's nobody to be yet.
        (await visitor.GetJsonAsync<DemoResponse>(DemoPath, Ct)).Available.Should().BeFalse();
        (await visitor.PostAsync(DemoPath, content: null, Ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);

        await SeedAsync(api);
        (await visitor.GetJsonAsync<DemoResponse>(DemoPath, Ct)).Available.Should().BeTrue();
        var signedIn = await visitor.PostAsync(DemoPath, content: null, Ct);
        signedIn.EnsureSuccessStatusCode();
        var member = await signedIn.ReadAsync<CurrentUserResponse>(Ct);
        member.Username.Should().Be(DemoSeeder.MainUsername);
        member.IsDemo.Should().BeTrue();
        (await visitor.GetJsonAsync<CurrentUserResponse>("/api/v1/auth/me", Ct)).Should().Be(member);

        (await off.CreateClient().GetJsonAsync<DemoResponse>(DemoPath, Ct)).Available.Should().BeFalse();
        (await off.CreateClient().PostAsync(DemoPath, content: null, Ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_visitors_old_token_coming_back_ends_only_their_own_session()
    {
        var clock = new FakeTimeProvider(DateTimeOffset.UtcNow);
        await using var api = await OpenDemoAsync(clock);
        var client = api.CreateCookielessClient();
        async Task<string> TokenAsync() =>
            (await client.PostAsync(DemoPath, content: null, Ct)).CookieValue(AuthCookies.RefreshToken);
        async Task<string> RefreshAsync(string token) =>
            (await client.RefreshWithAsync(token, Ct)).CookieValue(AuthCookies.RefreshToken);

        var (visitor, other) = (await TokenAsync(), await TokenAsync());
        var current = await RefreshAsync(await RefreshAsync(visitor));
        clock.Advance(new JwtOptions().RotationGracePeriod + TimeSpan.FromSeconds(1));
        await client.RefreshWithAsync(visitor, Ct);

        (await client.RefreshWithAsync(current, Ct)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.RefreshWithAsync(other, Ct)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_visitor_leaves_the_account_and_what_was_seeded_as_they_are()
    {
        await using var api = await OpenDemoAsync();
        var visitor = await VisitAsync(api);
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<SparksDbContext>();
        var spark = await db.Posts.Where(post => post.Author.Username == DemoSeeder.MainUsername).FirstAsync(Ct);
        var comment = await db.Comments.Where(comment => comment.Author.Username == DemoSeeder.MainUsername).FirstAsync(Ct);
        var liked = await db.PostLikes.Where(like => like.User.Username == DemoSeeder.MainUsername).FirstAsync(Ct);
        var own = await visitor.CreatePostAsync("Mine for a while", Ct);
        var edit = new { body = "Changed" };

        HttpResponseMessage[] refused =
        [
            await visitor.PatchAsJsonAsync("/api/v1/users/me", new { displayName = "Somebody else" }, Ct),
            await visitor.PutAsync("/api/v1/users/me/avatar", ContentHelpers.PngForm(), Ct),
            await visitor.DeleteAsync("/api/v1/users/me/avatar", Ct),
            await visitor.PatchAsJsonAsync($"/api/v1/posts/{spark.Id}", edit, Ct),
            await visitor.DeleteAsync($"/api/v1/posts/{spark.Id}", Ct),
            await visitor.PatchAsJsonAsync($"/api/v1/comments/{comment.Id}", edit, Ct),
            await visitor.DeleteAsync($"/api/v1/comments/{comment.Id}", Ct),
            await visitor.DeleteAsync($"/api/v1/posts/{liked.PostId}/like", Ct),
            await visitor.DeleteAsync("/api/v1/users/daniel_park/follow", Ct),
            await visitor.PutAsJsonAsync(
                "/api/v1/users/me/password",
                new ChangePasswordRequest { CurrentPassword = AuthHelpers.Password, NewPassword = "somebody-elses" },
                Ct),
            await visitor.GetAsync("/api/v1/users/me/sessions", Ct),
            await visitor.DeleteAsync("/api/v1/users/me/sessions", Ct),
            await visitor.DeleteAsync("/api/v1/users/me/sessions/1", Ct),
            await visitor.PostAsJsonAsync(
                "/api/v1/users/me/delete", new DeleteAccountRequest { Password = AuthHelpers.Password }, Ct),
        ];

        refused.Should().OnlyContain(response => response.StatusCode == HttpStatusCode.Forbidden);
        (await visitor.PatchAsJsonAsync($"/api/v1/posts/{own.Id}", edit, Ct)).StatusCode.Should().Be(HttpStatusCode.OK);
        (await visitor.DeleteAsync($"/api/v1/posts/{own.Id}", Ct)).StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task A_visitor_doesnt_see_the_messages_of_an_earlier_one()
    {
        await using var api = await OpenDemoAsync();
        var earlier = await VisitAsync(api);
        var (friend, friendUser) = await api.SignedInClientAsync(Ct);
        var opened = await (await earlier.PostJsonAsync(
            "/api/v1/conversations", new StartConversationRequest { Username = friendUser.Username }, Ct)).ReadAsync<ConversationResponse>(Ct);
        await SendAsync(earlier, opened.Id, "In private");
        await SendAsync(friend, opened.Id, "Of course");
        var unread = await UnreadAsync(earlier);

        var later = await VisitAsync(api);

        (await MessagesAsync(later, opened.Id)).Should().BeEmpty();
        (await UnreadAsync(later)).Should().Be(unread - 1).And.BePositive("the seeded ones are still there");
        var inbox = await later.GetJsonAsync<CursorPage<ConversationResponse>>("/api/v1/conversations", Ct);
        inbox.Items.Should().NotBeEmpty().And.NotContain(conversation => conversation.Id == opened.Id);
        await SendAsync(later, opened.Id, "Hello");
        (await MessagesAsync(later, opened.Id)).Should().Equal("Hello");
        (await MessagesAsync(friend, opened.Id)).Should().Equal("Hello", "Of course", "In private");
    }

    private async Task<WebApplicationFactory<Program>> OpenDemoAsync(TimeProvider? clock = null)
    {
        var api = Open(await factory.WithDatabaseAsync("SparksDemoVisits", Ct), clock);
        await SeedAsync(api);
        return api;
    }

    private static WebApplicationFactory<Program> Open(WebApplicationFactory<Program> api, TimeProvider? clock = null) =>
        api.WithWebHostBuilder(builder => builder
            .UseSetting($"{DemoOptions.SectionName}:{nameof(DemoOptions.SignIn)}", "true")
            .ConfigureTestServices(services => services.AddSingleton(clock ?? TimeProvider.System)));

    private static async Task SeedAsync(WebApplicationFactory<Program> api)
    {
        await using var scope = api.Services.CreateAsyncScope();
        await ActivatorUtilities.CreateInstance<DemoSeeder>(scope.ServiceProvider).RunAsync(AuthHelpers.Password, Ct);
    }

    private static async Task<HttpClient> VisitAsync(WebApplicationFactory<Program> api)
    {
        var visitor = api.CreateClient();
        (await visitor.PostAsync(DemoPath, content: null, Ct)).EnsureSuccessStatusCode();
        return visitor;
    }

    private static async Task SendAsync(HttpClient client, long conversationId, string body) =>
        (await client.PostJsonAsync($"/api/v1/conversations/{conversationId}/messages", new SendMessageRequest { Body = body }, Ct))
            .EnsureSuccessStatusCode();

    private static async Task<int> UnreadAsync(HttpClient client) =>
        (await client.GetJsonAsync<UnreadMessages>("/api/v1/conversations/unread-count", Ct)).Count;

    private static async Task<IEnumerable<string>> MessagesAsync(HttpClient client, long conversationId) =>
        (await client.GetJsonAsync<CursorPage<MessageResponse>>($"/api/v1/conversations/{conversationId}/messages?limit=50", Ct))
            .Items.Select(message => message.Body);
}
