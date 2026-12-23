using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.SignalR.Client;
using Sparks.Api.Realtime;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Realtime;

/// <summary>What a tab hears about the posts it shows: their likes, their comments, and who is writing one.</summary>
public sealed class PostLiveTests(SparksApiFactory factory)
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_like_and_its_removal_reach_everyone_showing_the_post()
    {
        var (author, _) = await factory.SignedInClientAsync(Ct);
        var (fan, fanUser) = await factory.SignedInClientAsync(Ct);
        var post = await author.CreatePostAsync("Watch this space", Ct);
        await using var tab = await WatchingAsync(post.Id);

        var liked = NextChangeAsync(tab, changed => changed.LikeCount == 1);
        await fan.PutAsync($"/api/v1/posts/{post.Id}/like", content: null, Ct);
        (await liked).Should().BeEquivalentTo(new
        {
            PostId = post.Id,
            CommentCount = 0,
            Likers = new[] { new { fanUser.Id, fanUser.Username } },
        });

        var unliked = NextChangeAsync(tab, changed => changed.LikeCount == 0);
        await fan.DeleteAsync($"/api/v1/posts/{post.Id}/like", Ct);
        (await unliked).Likers.Should().BeEmpty();
    }

    [Fact]
    public async Task A_comment_and_its_deletion_reach_everyone_showing_the_post()
    {
        var (author, _) = await factory.SignedInClientAsync(Ct);
        var post = await author.CreatePostAsync("Say something", Ct);
        await using var tab = await WatchingAsync(post.Id);

        var said = NextChangeAsync(tab, changed => changed.CommentCount == 1);
        var comment = await author.CommentAsync(post.Id, "Something.", Ct);
        (await said).LastComments.Should().ContainSingle().Which.Should().BeEquivalentTo(new { comment.Id, comment.Body });

        var deleted = NextChangeAsync(tab, changed => changed.CommentCount == 0);
        (await author.DeleteAsync($"/api/v1/comments/{comment.Id}", Ct)).EnsureSuccessStatusCode();
        (await deleted).LastComments.Should().BeEmpty();
    }

    [Fact]
    public async Task An_edited_comment_reaches_everyone_showing_the_post()
    {
        var (author, _) = await factory.SignedInClientAsync(Ct);
        var post = await author.CreatePostAsync("Say it better", Ct);
        var comment = await author.CommentAsync(post.Id, "Somthing.", Ct);
        await using var tab = await WatchingAsync(post.Id);

        var edited = NextChangeAsync(tab);
        (await author.PatchAsJsonAsync($"/api/v1/comments/{comment.Id}", new { body = "Something." }, Ct))
            .EnsureSuccessStatusCode();
        (await edited).LastComments.Should().ContainSingle().Which.Should().BeEquivalentTo(new { comment.Id, Body = "Something." });
    }

    [Fact]
    public async Task Typing_reaches_the_other_tabs_showing_the_post_and_no_others()
    {
        var (author, _) = await factory.SignedInClientAsync(Ct);
        var post = await author.CreatePostAsync("Go on, then", Ct);
        var otherPost = await author.CreatePostAsync("Not this one", Ct);
        var (_, writer, writerToken) = await factory.SignedInWithTokenAsync(Ct);
        await using var writing = await factory.ConnectLiveAsync(writerToken, Ct);
        await writing.InvokeAsync(nameof(RealtimeHub.WatchPosts), new[] { post.Id, otherPost.Id }, Ct);
        await using var reading = await WatchingAsync(post.Id);
        var heard = new List<long>();
        writing.On<PostTypingEvent>(nameof(IRealtimeClient.PostTyping), typing => heard.Add(typing.PostId));
        var seen = reading.NextAsync<PostTypingEvent>(nameof(IRealtimeClient.PostTyping), Ct);

        // Calls run in order, so an event for the other post would have come first.
        await writing.InvokeAsync(nameof(RealtimeHub.TypingOnPost), otherPost.Id, Ct);
        await writing.InvokeAsync(nameof(RealtimeHub.TypingOnPost), post.Id, Ct);

        (await seen).Should().BeEquivalentTo(new { PostId = post.Id, Member = new { writer.Id, writer.DisplayName } });
        heard.Should().BeEmpty("nobody needs telling that they're typing");
    }

    [Fact]
    public async Task A_tab_that_stopped_showing_a_post_hears_no_more_of_it()
    {
        var (author, _) = await factory.SignedInClientAsync(Ct);
        var gone = await author.CreatePostAsync("Scrolled past", Ct);
        var shown = await author.CreatePostAsync("Still here", Ct);
        await using var tab = await WatchingAsync(gone.Id, shown.Id);
        await tab.InvokeAsync(nameof(RealtimeHub.UnwatchPosts), new[] { gone.Id }, Ct);
        var next = NextChangeAsync(tab);

        await author.CommentAsync(gone.Id, "Anyone?", Ct);
        await author.CommentAsync(shown.Id, "Hello.", Ct);

        (await next).PostId.Should().Be(shown.Id);
    }

    private async Task<HubConnection> WatchingAsync(params long[] postIds)
    {
        var (_, _, token) = await factory.SignedInWithTokenAsync(Ct);
        var tab = await factory.ConnectLiveAsync(token, Ct);
        await tab.InvokeAsync(nameof(RealtimeHub.WatchPosts), postIds, Ct);
        return tab;
    }

    private static Task<PostChangedEvent> NextChangeAsync(HubConnection tab, Func<PostChangedEvent, bool>? matches = null) =>
        tab.NextAsync(nameof(IRealtimeClient.PostChanged), Ct, matches);
}
