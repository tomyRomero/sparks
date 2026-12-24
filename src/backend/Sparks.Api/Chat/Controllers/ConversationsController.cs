using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Models;
using Sparks.Api.Chat.Services;
using Sparks.Api.Common.Models;
using Sparks.Api.Common.Security;

namespace Sparks.Api.Chat.Controllers;

/// <summary>To anyone but its two participants, a conversation doesn't exist.</summary>
[ApiController]
[Route("api/v1/conversations")]
public sealed class ConversationsController(ChatService chat) : ControllerBase
{
    private Reader Reader => new(User.GetUserId(), User.GetSessionId());

    [HttpGet]
    public Task<CursorPage<ConversationResponse>> GetInbox([FromQuery] InboxQuery query, CancellationToken ct) =>
        chat.GetInboxAsync(Reader, query, ct);

    [HttpPost]
    [ProducesResponseType<ConversationResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ConversationResponse>(StatusCodes.Status201Created)]
    [EnableRateLimiting(RateLimitPolicies.Writes)]
    public async Task<IActionResult> Open(StartConversationRequest request, CancellationToken ct)
    {
        var (id, created) = await chat.OpenAsync(User.GetUserId(), request.Username.Trim(), ct);
        var conversation = await chat.GetAsync(id, Reader, ct);
        return created
            ? CreatedAtAction(nameof(Get), new { id }, conversation)
            : Ok(conversation);
    }

    [HttpGet("unread-count")]
    public async Task<UnreadMessages> GetUnreadCount(CancellationToken ct) =>
        new(await chat.CountUnreadAsync(Reader, ct));

    [HttpGet("{id:long}")]
    public Task<ConversationResponse> Get(long id, CancellationToken ct) =>
        chat.GetAsync(id, Reader, ct);

    [HttpGet("{id:long}/messages")]
    public Task<CursorPage<MessageResponse>> GetMessages(long id, [FromQuery] PageRequest page, CancellationToken ct) =>
        chat.GetMessagesAsync(id, Reader, page, ct);

    [HttpPost("{id:long}/messages")]
    [ProducesResponseType<MessageResponse>(StatusCodes.Status201Created)]
    [EnableRateLimiting(RateLimitPolicies.Writes)]
    public async Task<IActionResult> Send(long id, SendMessageRequest request, CancellationToken ct)
    {
        var message = await chat.SendAsync(id, User.GetUserId(), request, ct);
        return StatusCode(StatusCodes.Status201Created, message);
    }

    [HttpPost("{id:long}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> MarkRead(long id, MarkMessagesReadRequest request, CancellationToken ct)
    {
        await chat.MarkReadAsync(id, User.GetUserId(), request.UpToMessageId!.Value, ct);
        return NoContent();
    }
}
