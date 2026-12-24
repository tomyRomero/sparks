using Sparks.Api.Common.Errors;

namespace Sparks.Api.Chat.Services;

internal static class ChatErrors
{
    /// <summary>Also for someone who isn't in the conversation.</summary>
    public static ApiException ConversationNotFound() =>
        ApiException.NotFound("CONVERSATION_NOT_FOUND", "That conversation doesn’t exist.");

    public static ApiException CannotMessageYourself() =>
        ApiException.BadRequest("CANNOT_MESSAGE_YOURSELF", "You can’t start a conversation with yourself.");
}
