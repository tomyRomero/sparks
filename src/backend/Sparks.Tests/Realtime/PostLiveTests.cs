using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.SignalR.Client;
using Sparks.Api.Posts.Data;
using Sparks.Api.Realtime;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Realtime;

public sealed class PostLiveTests(SparksApiFactory factory)
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_new_post_is_told_to_every_member_and_again_to_the_authors_followers()
    {
        var (author, authorUser) = await factory.SignedInClientAsync(Ct);
        var (follower, _, followerToken) = await factory.SignedInWithTokenAsync(Ct);
        (await follower.PutAsync($"/api/v1/users/{authorUser.Username}/follow", content: null, Ct)).EnsureSuccessStatusCode();
        await using var following = await factory.ConnectLiveAsync(followerToken, Ct);
        var (_, _, strangerToken) = await factory.SignedInWithTokenAsync(Ct);
        await using var stranger = await factory.ConnectLiveAsync(strangerToken, Ct);
        var heard = new List<PostAddedEvent>();
        stranger.On<PostAddedEvent>(nameof(IRealtimeClient.PostAdded), heard.Add);
        var toFollower = following.NextAsync<PostAddedEvent>(nameof(IRealtimeClient.PostAdded), Ct, added => added.ToFollowers);

        var post = await author.CreatePostAsync("Hot off the press", Ct);
        (await toFollower).Should().Be(new PostAddedEvent(post.Id, authorUser.Id, SparkKind.Regular, HasPicture: false, ToFollowers: true));

        // Once the next one is there, everything about the first has come.
        var next = stranger.NextAsync<PostAddedEvent>(
            nameof(IRealtimeClient.PostAdded), Ct, added => added.AuthorId == authorUser.Id && added.PostId != post.Id);
        await author.CreatePostAsync("And another", Ct);
        await next;
        heard.Where(added => added.PostId == post.Id).Should().ContainSingle().Which.ToFollowers.Should().BeFalse();
    }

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
        (await unliked).Version.Should().BeGreaterThan((await liked).Version, "a page leaves out a change older than one it showed");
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
        await writing.InvokeAsync(nameof(RealtimeHub.WatchPosts), new[] { post.Id }, Ct);
        await using var writingElsewhere = await WatchingAsync(otherPost.Id);
        await using var reading = await WatchingAsync(post.Id);
        var heard = new List<long>();
        writing.On<PostTypingEvent>(nameof(IRealtimeClient.PostTyping), typing => heard.Add(typing.PostId));
        var seen = reading.NextAsync<PostTypingEvent>(nameof(IRealtimeClient.PostTyping), Ct);

        // A call returns once its event is sent. Had one gone out for the other post, it would have come first.
        await writingElsewhere.InvokeAsync(nameof(RealtimeHub.TypingOnPost), otherPost.Id, Ct);
        await writing.InvokeAsync(nameof(RealtimeHub.TypingOnPost), post.Id, Ct);

        (await seen).Should().BeEquivalentTo(new { PostId = post.Id, Member = new { writer.Id, writer.DisplayName } });
        heard.Should().BeEmpty("nobody needs telling that they're typing");
    }

    [Fact]
    public async Task A_members_typing_is_told_no_more_than_so_often()
    {
        var (author, _) = await factory.SignedInClientAsync(Ct);
        var post = await author.CreatePostAsync("Tap tap tap", Ct);
        var (_, hasty, hastyToken) = await factory.SignedInWithTokenAsync(Ct);
        await using var hastyTab = await factory.ConnectLiveAsync(hastyToken, Ct);
        var (_, last, lastToken) = await factory.SignedInWithTokenAsync(Ct);
        await using var lastTab = await factory.ConnectLiveAsync(lastToken, Ct);
        await using var reading = await WatchingAsync(post.Id);
        var heard = new List<long>();
        reading.On<PostTypingEvent>(nameof(IRealtimeClient.PostTyping), typing => heard.Add(typing.Member.Id));
        var all = reading.NextAsync<PostTypingEvent>(nameof(IRealtimeClient.PostTyping), Ct, typing => typing.Member.Id == last.Id);

        await hastyTab.InvokeAsync(nameof(RealtimeHub.TypingOnPost), post.Id, Ct);
        await hastyTab.InvokeAsync(nameof(RealtimeHub.TypingOnPost), post.Id, Ct);
        await lastTab.InvokeAsync(nameof(RealtimeHub.TypingOnPost), post.Id, Ct);

        await all;
        heard.Should().Equal(hasty.Id, last.Id);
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
