using System.Net;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sparks.Api.Activity.Models;
using Sparks.Api.Auth.Models;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Models;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Seeding;
using Sparks.Api.Users.Models;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Seeding;

/// <summary>The demo data: seeded once, through the real services, ready to sign in to.</summary>
public sealed class DemoSeederTests(SparksApiFactory factory)
{
    private const string DemoPath = "/api/v1/auth/demo";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Seeding_fills_the_database_once_with_a_member_ready_to_sign_in()
    {
        var first = await SeedAsync();
        var second = await SeedAsync();
        var nova = factory.CreateClient();
        var signIn = await nova.LogInAsync(DemoSeeder.MainUsername, AuthHelpers.Password, Ct);

        first.Should().BeTrue();
        second.Should().BeFalse("seeding twice would duplicate everything");
        signIn.EnsureSuccessStatusCode();

        // What the demo is for: someone to sign in as, with something waiting.
        (await nova.GetJsonAsync<UnreadActivity>("/api/v1/activity/unread-count", Ct)).Count.Should().BePositive();
        (await nova.GetJsonAsync<UnreadMessages>("/api/v1/conversations/unread-count", Ct)).Count.Should().BePositive();

        await using var db = factory.CreateDbContext();
        var seededKinds = await db.Posts
            .Where(post => post.Author.Email.EndsWith("@sparks.test"))
            .Select(post => post.Kind)
            .Distinct()
            .ToListAsync(Ct);
        seededKinds.Should().BeEquivalentTo(Enum.GetValues<SparkKind>(), "the demo shows every kind of spark");

        // A database seeded before members could follow each other gets the follows on the next run.
        var followingBefore = (await ProfileAsync(nova)).FollowingCount;
        await db.Follows.Where(follow => follow.Follower.Username == DemoSeeder.MainUsername).ExecuteDeleteAsync(Ct);
        (await SeedAsync()).Should().BeTrue();
        (await ProfileAsync(nova)).FollowingCount.Should().Be(followingBefore).And.BePositive();
    }

    [Fact]
    public async Task The_feed_opens_on_different_kinds_with_pictures_and_people_talking()
    {
        await using var api = await factory.WithDatabaseAsync("SparksDemoFeed", Ct);
        await SeedAsync(api);

        var visitor = api.CreateClient();
        var feed = (await visitor.GetJsonAsync<CursorPage<PostResponse>>("/api/v1/posts?limit=50", Ct)).Items;

        feed.Take(5).Select(post => post.Kind).Should().OnlyHaveUniqueItems();
        feed.Should().OnlyContain(post => post.LastComments.Count > 0 && post.Likers.Count > 0);
        feed.Should().OnlyContain(post => post.Author.AvatarUrl != null);

        // The demo's own pictures, whichever AI is set.
        var pictures = feed.Where(post => post.ImageUrl is not null).ToList();
        pictures.Should().HaveCount(6);
        foreach (var picture in pictures)
        {
            var file = await visitor.GetAsync(picture.ImageUrl, Ct);
            file.Content.Headers.ContentType!.MediaType.Should().Be("image/jpeg");
        }
    }

    [Fact]
    public async Task A_visitor_can_try_the_demo_only_where_its_turned_on_and_seeded()
    {
        await using var api = (await factory.WithDatabaseAsync("SparksDemo", Ct))
            .WithWebHostBuilder(builder => builder.UseSetting($"{DemoOptions.SectionName}:{nameof(DemoOptions.SignIn)}", "true"));
        var visitor = api.CreateClient();

        // Turned on, but there's nobody to be yet.
        (await visitor.GetJsonAsync<DemoResponse>(DemoPath, Ct)).Available.Should().BeFalse();
        (await visitor.PostAsync(DemoPath, content: null, Ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);

        await SeedAsync(api);
        (await visitor.GetJsonAsync<DemoResponse>(DemoPath, Ct)).Available.Should().BeTrue();
        var signedIn = await visitor.PostAsync(DemoPath, content: null, Ct);
        signedIn.EnsureSuccessStatusCode();
        (await signedIn.ReadAsync<CurrentUserResponse>(Ct)).Username.Should().Be(DemoSeeder.MainUsername);
        (await visitor.GetJsonAsync<CurrentUserResponse>("/api/v1/auth/me", Ct)).Username.Should().Be(DemoSeeder.MainUsername);

        // The same database with the setting left alone.
        await using var off = await factory.WithDatabaseAsync("SparksDemo", Ct);
        (await off.CreateClient().GetJsonAsync<DemoResponse>(DemoPath, Ct)).Available.Should().BeFalse();
        (await off.CreateClient().PostAsync(DemoPath, content: null, Ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    private static Task<ProfileResponse> ProfileAsync(HttpClient client) =>
        client.GetJsonAsync<ProfileResponse>($"/api/v1/users/{DemoSeeder.MainUsername}", Ct);

    private async Task<bool> SeedAsync(WebApplicationFactory<Program>? api = null)
    {
        await using var scope = (api ?? factory).Services.CreateAsyncScope();
        return await ActivatorUtilities.CreateInstance<DemoSeeder>(scope.ServiceProvider).RunAsync(AuthHelpers.Password, Ct);
    }
}
