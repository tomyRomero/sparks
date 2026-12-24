using System.ComponentModel.DataAnnotations;

namespace Sparks.Api.Ai;

/// <summary>The sample providers are the default and need no keys.</summary>
public sealed class AiOptions
{
    public const string SectionName = "Ai";

    public AiTextProvider TextProvider { get; set; } = AiTextProvider.Sample;
    public AiImageProvider ImageProvider { get; set; } = AiImageProvider.Sample;

    /// <summary>Drafts and pictures together, per UTC day.</summary>
    public int DailyPerMember { get; set; } = 20;

    /// <summary>Cloudflare's free day paints about 170 pictures.</summary>
    public int DailyForEveryone { get; set; } = 150;
}

public enum AiTextProvider
{
    Sample,
    Gemini,
}

public enum AiImageProvider
{
    Sample,
    Cloudflare,
}

public sealed class GeminiOptions
{
    public const string SectionName = "Ai:Gemini";

    [Required]
    public string ApiKey { get; set; } = string.Empty;

    /// <summary>
    /// On Gemini's free tier. Flash-Lite barely thinks by default, which leaves the output budget for the draft.
    /// </summary>
    [Required]
    public string Model { get; set; } = "gemini-3.5-flash-lite";
}

public sealed class CloudflareAiOptions
{
    public const string SectionName = "Ai:Cloudflare";

    [Required]
    public string AccountId { get; set; } = string.Empty;

    [Required]
    public string ApiToken { get; set; } = string.Empty;

    [Required]
    public string Model { get; set; } = "@cf/black-forest-labs/flux-1-schnell";
}
