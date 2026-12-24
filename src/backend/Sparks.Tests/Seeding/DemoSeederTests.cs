using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sparks.Api.Activity.Models;
using Sparks.Api.Chat.Models;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Seeding;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Models;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Seeding;

public sealed class DemoSeederTests(SparksApiFactory factory)
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Seeding_fills_the_database_once_with_a_member_ready_to_sign_in()
    {
        var first = await SeedAsync();
        var second = await SeedAsync();
        var maria = factory.CreateClient();
        var signIn = await maria.LogInAsync(DemoSeeder.MainUsername, AuthHelpers.Password, Ct);

        first.Should().BeTrue();
        second.Should().BeFalse("seeding twice would duplicate everything");
        signIn.EnsureSuccessStatusCode();

        (await maria.GetJsonAsync<UnreadActivity>("/api/v1/activity/unread-count", Ct)).Count.Should().BePositive();
        (await maria.GetJsonAsync<UnreadMessages>("/api/v1/conversations/unread-count", Ct)).Count.Should().BePositive();

        await using var db = factory.CreateDbContext();
        var seededKinds = await db.Posts
            .Where(post => post.Author.Email.EndsWith("@sparks.test"))
            .Select(post => post.Kind)
            .Distinct()
            .ToListAsync(Ct);
        seededKinds.Should().BeEquivalentTo(Enum.GetValues<SparkKind>(), "the demo shows every kind of spark");

        (await ProfileAsync(maria)).FollowingCount.Should().BePositive();
    }

    [Fact]
    public async Task Seeding_that_fails_halfway_can_be_run_again()
    {
        await using var api = await factory.WithDatabaseAsync("SparksDemoHalf", Ct);
        await using var full = api.WithWebHostBuilder(builder => builder.ConfigureTestServices(
            services => services.AddSingleton<IFileStorage>(new FullStorage(room: 3))));

        await FluentActions.Awaiting(() => SeedAsync(full)).Should().ThrowAsync<IOException>();

        (await SeedAsync(api)).Should().BeTrue();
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

        var pictures = feed.Where(post => post.ImageUrl is not null).ToList();
        pictures.Should().HaveCount(6).And.OnlyContain(post => post.ImageDescription != null);
        foreach (var picture in pictures)
        {
            var file = await visitor.GetAsync(picture.ImageUrl, Ct);
            file.Content.Headers.ContentType!.MediaType.Should().Be("image/jpeg");
        }
    }

    private sealed class FullStorage(int room) : IFileStorage
    {
        private int _stored;

        public Task SaveAsync(string key, Stream content, CancellationToken ct) =>
            ++_stored > room ? throw new IOException("No room left.") : Task.CompletedTask;

        public Task<Stream?> OpenReadAsync(string key, CancellationToken ct) => Task.FromResult<Stream?>(null);

        public Task DeleteAsync(string key, CancellationToken ct) => Task.CompletedTask;
    }

    private static Task<ProfileResponse> ProfileAsync(HttpClient client) =>
        client.GetJsonAsync<ProfileResponse>($"/api/v1/users/{DemoSeeder.MainUsername}", Ct);

    private async Task<bool> SeedAsync(WebApplicationFactory<Program>? api = null)
    {
        await using var scope = (api ?? factory).Services.CreateAsyncScope();
        return await ActivatorUtilities.CreateInstance<DemoSeeder>(scope.ServiceProvider).RunAsync(AuthHelpers.Password, Ct);
    }
}
