using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Sparks.Api.Common.Constants;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Models;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Chat.Models;

public sealed record ConversationResponse(
    long Id,
    UserSummary With,
    MessageResponse? LastMessage,
    int UnreadCount,
    DateTime LastMessageAt);

/// <param name="SharedPost">Null with an empty body means the shared spark was deleted.</param>
public sealed record MessageResponse(
    long Id,
    long ConversationId,
    long SenderId,
    string Body,
    SharedSparkResponse? SharedPost,
    DateTime CreatedAt,
    DateTime? ReadAt,
    Guid? Key);

public sealed record InboxQuery : PageRequest
{
    [StringLength(InputLimits.SearchMaxLength)]
    public string? Q { get; init; }
}

public sealed record StartConversationRequest
{
    [Required, StringLength(InputLimits.UsernameMaxLength)]
    public string Username { get; init; } = string.Empty;
}

public sealed record SendMessageRequest : IValidatableObject
{
    /// <summary>Made by the sender. The same key twice posts one message.</summary>
    public Guid? Key { get; init; }

    [StringLength(InputLimits.MessageBodyMaxLength)]
    public string Body { get; init; } = string.Empty;

    [Range(1, long.MaxValue)]
    public long? SharedPostId { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (string.IsNullOrWhiteSpace(Body) && SharedPostId is null)
        {
            // MVC uses this name as given, without the JSON naming policy.
            yield return new ValidationResult(
                "Write a message or share a spark.", [JsonNamingPolicy.CamelCase.ConvertName(nameof(Body))]);
        }
    }
}

public sealed record MarkMessagesReadRequest
{
    /// <summary>Later ones stay unread, in case one arrives while the chat is open.</summary>
    [Required, Range(1, long.MaxValue)]
    public long? UpToMessageId { get; init; }
}

public sealed record UnreadMessages(int Count);
