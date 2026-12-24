using Sparks.Api.Posts.Data;

namespace Sparks.Api.Ai.Services;

public interface ISparkWriter
{
    /// <summary>
    /// Returns the draft written so far, again each time the AI has added to it. If the AI fails before its first words,
    /// this throws. If it fails later, no more drafts come.
    /// </summary>
    IAsyncEnumerable<SparkDraft> DraftAsync(SparkKind kind, string prompt, CancellationToken ct);
}

/// <param name="ImagePrompt">Null for kinds without a picture.</param>
/// <param name="Finished">True on the last one. Without it the draft broke off.</param>
public sealed record SparkDraft(string Body, string? ImagePrompt, bool Finished = false);
