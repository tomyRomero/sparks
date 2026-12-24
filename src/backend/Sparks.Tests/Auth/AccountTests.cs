using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Ai.Data;
using Sparks.Api.Auth.Models;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Models;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Users.Models;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Auth;

public sealed class AccountTests(SparksApiFactory factory)
{
    private const string Users = "/api/v1/users";
    private const string Account = Users + "/me";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_new_password_ends_the_other_sessions_and_keeps_this_one()
    {
        var newPassword = AuthHelpers.Password + "-new";
        var (here, user) = await factory.SignedInClientAsync(Ct);
        var elsewhere = factory.CreateClient();
        await elsewhere.LogInAsync(user.Email, AuthHelpers.Password, Ct);

        var wrong = await ChangePasswordAsync(here, "not-" + AuthHelpers.Password, newPassword);
        (await wrong.ProblemCodeAsync(Ct)).Should().Be("WRONG_PASSWORD");
        (await StatusAsync(elsewhere)).Should().Be(HttpStatusCode.OK);

        (await ChangePasswordAsync(here, AuthHelpers.Password, newPassword)).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await StatusAsync(here)).Should().Be(HttpStatusCode.OK);
        (await StatusAsync(elsewhere)).Should().Be(HttpStatusCode.Unauthorized);
        (await elsewhere.PostAsync("/api/v1/auth/refresh", content: null, Ct)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await elsewhere.LogInAsync(user.Email, AuthHelpers.Password, Ct)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await elsewhere.LogInAsync(user.Email, newPassword, Ct)).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task A_member_ends_only_their_own_sessions()
    {
        var (member, user) = await factory.SignedInClientAsync(Ct);
        var phone = factory.CreateClient();
        await phone.LogInAsync(user.Email, AuthHelpers.Password, Ct);
        var (stranger, _) = await factory.SignedInClientAsync(Ct);
        var theirs = (await SessionsAsync(stranger)).Single();

        var own = await SessionsAsync(member);
        own.Select(session => session.Current).Should().Equal(true, false);
        await member.DeleteAsync($"{Account}/sessions/{theirs.Id}", Ct);
        await member.DeleteAsync($"{Account}/sessions/{own[1].Id}", Ct);

        (await StatusAsync(stranger)).Should().Be(HttpStatusCode.OK);
        (await StatusAsync(phone)).Should().Be(HttpStatusCode.Unauthorized);
        (await SessionsAsync(member)).Should().ContainSingle().Which.Current.Should().BeTrue();
    }

    [Fact]
    public async Task Deleting_an_account_leaves_nothing_of_it_and_everything_of_others()
    {
        var (leaver, gone) = await factory.SignedInClientAsync(Ct);
        var (friend, friendUser) = await factory.SignedInClientAsync(Ct);
        var (other, otherUser) = await factory.SignedInClientAsync(Ct);

        var picture = await leaver.CreatePictureAsync("Going", SparkKind.Photography, Ct);
        await leaver.PostAsync("/api/v1/images", ContentHelpers.PngForm(), Ct);
        await leaver.PutAsync($"{Account}/avatar", ContentHelpers.PngForm(), Ct);
        await leaver.PostAsJsonAsync("/api/v1/auth/forgot-password", new { email = gone.Email }, Ct);
        await friend.ReplyAsync((await friend.CommentAsync(picture.Id, "On theirs", Ct)).Id, "And again", Ct);

        var kept = await friend.CreatePictureAsync("Staying", SparkKind.Photography, Ct);
        var keptComment = await other.CommentAsync(kept.Id, "Staying too", Ct);
        await leaver.ReplyAsync(keptComment.Id, "Going", Ct);
        await friend.ReplyAsync((await leaver.CommentAsync(kept.Id, "Going", Ct)).Id, "Goes with it", Ct);
        foreach (var member in new[] { leaver, other })
        {
            await member.PutAsync($"/api/v1/posts/{kept.Id}/like", content: null, Ct);
            await member.PutAsync($"/api/v1/comments/{keptComment.Id}/like", content: null, Ct);
            await member.PutAsync($"{Users}/{friendUser.Username}/follow", content: null, Ct);
        }

        await friend.PutAsync($"{Users}/{gone.Username}/follow", content: null, Ct);
        await MessageAsync(leaver, friendUser.Username, "Goodbye", sharedPostId: null);
        await MessageAsync(friend, gone.Username, "Goodbye", sharedPostId: null);
        var chat = await MessageAsync(friend, otherUser.Username, "Look at this", picture.Id);
        await using var db = factory.CreateDbContext();
        db.AiUsage.Add(new AiUsageEntity { Day = DateOnly.FromDateTime(DateTime.UtcNow), MemberId = gone.Id, Used = 1 });
        await db.SaveChangesAsync(Ct);

        var pictures = db.Uploads.Where(upload => upload.Key.Contains($"/{gone.Id}/")).Select(upload => upload.Key);
        var stored = await pictures.ToListAsync(Ct);
        stored.Should().HaveCount(3);

        var wrong = await DeleteAsync(leaver, "not-" + AuthHelpers.Password);
        (await wrong.ProblemCodeAsync(Ct)).Should().Be("WRONG_PASSWORD");
        var deleted = await DeleteAsync(leaver, AuthHelpers.Password);

        deleted.StatusCode.Should().Be(HttpStatusCode.NoContent);
        deleted.SetCookie(AuthCookies.RefreshToken)!.Expires.Should().BeBefore(DateTimeOffset.UtcNow);
        // Foreign keys already guard every other table that names a member.
        (await db.Users.AnyAsync(user => user.Id == gone.Id, Ct)).Should().BeFalse();
        (await db.AiUsage.AnyAsync(usage => usage.MemberId == gone.Id, Ct)).Should().BeFalse();
        (await pictures.AnyAsync(Ct)).Should().BeFalse();
        stored.Should().NotContain(key => File.Exists(Path.Combine(factory.StorageRoot, key)));

        var spark = await friend.GetJsonAsync<PostResponse>($"/api/v1/posts/{kept.Id}", Ct);
        (spark.LikeCount, spark.CommentCount).Should().Be((1, 1));
        (await friend.GetAsync(spark.ImageUrl, Ct)).StatusCode.Should().Be(HttpStatusCode.OK);
        (await friend.GetJsonAsync<CommentResponse>($"/api/v1/comments/{keptComment.Id}", Ct))
            .Should().BeEquivalentTo(new { LikeCount = 1, ReplyCount = 0 });
        var profile = await friend.GetJsonAsync<ProfileResponse>($"{Users}/{friendUser.Username}", Ct);
        (profile.FollowerCount, profile.FollowingCount).Should().Be((1, 0));
        (await friend.GetJsonAsync<CursorPage<ConversationResponse>>("/api/v1/conversations", Ct))
            .Items.Should().ContainSingle().Which.LastMessage.Should().BeEquivalentTo(new { chat.Body, SharedPost = (object?)null });
    }

    private static async Task<MessageResponse> MessageAsync(HttpClient from, string to, string body, long? sharedPostId)
    {
        var opened = await from.PostJsonAsync("/api/v1/conversations", new StartConversationRequest { Username = to }, Ct);
        var chat = await opened.ReadAsync<ConversationResponse>(Ct);
        var sent = await from.PostJsonAsync(
            $"/api/v1/conversations/{chat.Id}/messages", new SendMessageRequest { Body = body, SharedPostId = sharedPostId }, Ct);
        sent.EnsureSuccessStatusCode();
        return await sent.ReadAsync<MessageResponse>(Ct);
    }

    private static Task<HttpResponseMessage> ChangePasswordAsync(HttpClient member, string current, string next) =>
        member.PutAsJsonAsync($"{Account}/password", new ChangePasswordRequest { CurrentPassword = current, NewPassword = next }, Ct);

    private static Task<HttpResponseMessage> DeleteAsync(HttpClient member, string password) =>
        member.PostAsJsonAsync($"{Account}/delete", new DeleteAccountRequest { Password = password }, Ct);

    private static Task<List<SessionResponse>> SessionsAsync(HttpClient member) =>
        member.GetJsonAsync<List<SessionResponse>>($"{Account}/sessions", Ct);

    private static async Task<HttpStatusCode> StatusAsync(HttpClient member) =>
        (await member.GetAsync("/api/v1/auth/me", Ct)).StatusCode;
}
