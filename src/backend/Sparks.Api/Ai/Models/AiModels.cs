using System.ComponentModel.DataAnnotations;
using Sparks.Api.Common.Constants;
using Sparks.Api.Posts.Data;

namespace Sparks.Api.Ai.Models;

public sealed record DraftRequest
{
    [Required]
    public SparkKind? Kind { get; init; }

    [Required, StringLength(InputLimits.AiPromptMaxLength)]
    public string Prompt { get; init; } = string.Empty;
}

public sealed record ImageRequest
{
    [Required, StringLength(InputLimits.AiPromptMaxLength)]
    public string Prompt { get; init; } = string.Empty;
}
