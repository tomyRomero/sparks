using System.Net;
using FluentAssertions;
using Sparks.Api.Chat.Models;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Common;

public sealed class LimitTests(SparksApiFactory factory)
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_member_shares_at_most_30_sparks_an_hour()
    {
        var (member, _) = await factory.SignedInClientAsync(Ct);
        for (var i = 0; i < 30; i++)
        {
            await member.CreatePostAsync("Again", Ct);
        }

        var refused = await member.PostJsonAsync(
            "/api/v1/posts", new CreatePostRequest { Kind = SparkKind.Regular, Body = "Again" }, Ct);

        refused.StatusCode.Should().Be(HttpStatusCode.TooManyRequests);
        (await refused.ProblemCodeAsync(Ct)).Should().Be("TOO_MANY_REQUESTS");
        refused.Headers.RetryAfter!.Delta.Should().BePositive().And.BeLessThanOrEqualTo(TimeSpan.FromHours(1));
    }

    [Fact]
    public async Task Comments_messages_likes_and_follows_share_a_limit_of_60_a_minute()
    {
        var (author, authorUser) = await factory.SignedInClientAsync(Ct);
        var post = await author.CreatePostAsync("Popular", Ct);
        var (member, _) = await factory.SignedInClientAsync(Ct);
        Func<Task<HttpResponseMessage>>[] writes =
        [
            () => member.PostJsonAsync($"/api/v1/posts/{post.Id}/comments", new CommentRequest { Body = "Again" }, Ct),
            () => member.PostJsonAsync("/api/v1/conversations", new StartConversationRequest { Username = authorUser.Username }, Ct),
            () => member.PutAsync($"/api/v1/posts/{post.Id}/like", content: null, Ct),
            () => member.PutAsync($"/api/v1/users/{authorUser.Username}/follow", content: null, Ct),
        ];

        // All at once. One after another, a slow machine could spread them over two windows.
        var responses = await Task.WhenAll(Enumerable.Range(0, 64).Select(i => writes[i % writes.Length]()));

        responses.Count(response => response.IsSuccessStatusCode).Should().Be(60);
        responses.Count(response => response.StatusCode == HttpStatusCode.TooManyRequests).Should().Be(4);
    }
}
