using Sparks.Api.Common.Errors;

namespace Sparks.Api.Ai.Services;

internal static class AiErrors
{
    public static ApiException NotAnAiKind() =>
        ApiException.BadRequest("NOT_AN_AI_KIND", "Notes are written by hand.");

    public static ApiException Unavailable() =>
        new(StatusCodes.Status503ServiceUnavailable, "AI_UNAVAILABLE", "The AI isn’t available right now. Try again in a moment.");

    public static ApiException MemberDaySpent(TimeSpan untilTomorrow) =>
        ApiException.TooMany("AI_MEMBER_DAY_SPENT", "That’s all your AI for today. There’s more tomorrow.", untilTomorrow);

    public static ApiException DaySpent(TimeSpan untilTomorrow) =>
        ApiException.TooMany("AI_DAY_SPENT", "Sparks has used all its AI for today. There’s more tomorrow.", untilTomorrow);

    public static ApiException Declined() =>
        new(StatusCodes.Status422UnprocessableEntity, "PROMPT_DECLINED", "The AI declined that prompt. Try rephrasing it.");
}
