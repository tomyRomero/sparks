using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Models;
using Sparks.Api.Common.Security;
using Sparks.Api.Posts.Models;
using Sparks.Api.Posts.Services;

namespace Sparks.Api.Posts.Controllers;

/// <summary>Comments directly on a post are under <c>/posts/{id}/comments</c>.</summary>
[ApiController]
[Route("api/v1/comments")]
public sealed class CommentsController(CommentService comments) : ControllerBase
{
    [HttpGet("{id:long}")]
    [AllowAnonymous]
    public Task<CommentResponse> Get(long id, CancellationToken ct) =>
        comments.GetAsync(id, User.FindUserId(), ct);

    [HttpGet("{id:long}/replies")]
    [AllowAnonymous]
    public Task<CursorPage<CommentResponse>> GetReplies(long id, [FromQuery] PageRequest page, CancellationToken ct) =>
        comments.GetRepliesAsync(id, page, User.FindUserId(), ct);

    [HttpPost("{id:long}/replies")]
    [ProducesResponseType<CommentResponse>(StatusCodes.Status201Created)]
    [EnableRateLimiting(RateLimitPolicies.Writes)]
    public async Task<IActionResult> Reply(long id, CommentRequest request, CancellationToken ct)
    {
        var reply = await comments.ReplyAsync(id, User.GetUserId(), request, ct);
        return CreatedAtAction(nameof(Get), new { id = reply.Id }, reply);
    }

    [HttpPatch("{id:long}")]
    [EnableRateLimiting(RateLimitPolicies.Writes)]
    public Task<CommentResponse> Update(long id, CommentRequest request, CancellationToken ct) =>
        comments.UpdateAsync(id, User.GetUserId(), request, ct);

    [HttpDelete("{id:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(long id, CancellationToken ct)
    {
        await comments.DeleteAsync(id, User.GetUserId(), ct);
        return NoContent();
    }

    [HttpPut("{id:long}/like")]
    [EnableRateLimiting(RateLimitPolicies.Writes)]
    public Task<LikeState> Like(long id, CancellationToken ct) =>
        comments.LikeAsync(id, User.GetUserId(), ct);

    [HttpDelete("{id:long}/like")]
    [EnableRateLimiting(RateLimitPolicies.Writes)]
    public Task<LikeState> Unlike(long id, CancellationToken ct) =>
        comments.UnlikeAsync(id, User.GetUserId(), ct);
}
