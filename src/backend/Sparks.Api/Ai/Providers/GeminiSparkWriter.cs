using System.Net.ServerSentEvents;
using System.Runtime.CompilerServices;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Options;
using Sparks.Api.Ai.Services;
using Sparks.Api.Common;
using Sparks.Api.Common.Constants;
using Sparks.Api.Common.Errors;
using Sparks.Api.Posts.Data;

namespace Sparks.Api.Ai.Providers;

/// <summary>Gemini answers in a JSON schema, with the draft and the image prompt in separate fields.</summary>
public sealed class GeminiSparkWriter(HttpClient http, IOptions<GeminiOptions> options, ILogger<GeminiSparkWriter> logger)
    : ISparkWriter
{
    public const string BaseAddress = "https://generativelanguage.googleapis.com/";

    private static readonly TimeSpan LongestDraft = TimeSpan.FromSeconds(60);

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private static readonly object DraftSchema = new
    {
        type = "OBJECT",
        properties = new { body = new { type = "STRING" } },
        required = new[] { "body" },
    };

    private static readonly object DraftWithImageSchema = new
    {
        type = "OBJECT",
        properties = new { body = new { type = "STRING" }, imagePrompt = new { type = "STRING" } },
        required = new[] { "body", "imagePrompt" },
    };

    public async IAsyncEnumerable<SparkDraft> DraftAsync(
        SparkKind kind, string prompt, [EnumeratorCancellation] CancellationToken ct)
    {
        var brief = SparkBriefs.For(kind);
        var instructions = brief.HasImage
            ? $"{SparkBriefs.Rules}\n\n{brief.Instructions}\n\n{SparkBriefs.ImagePromptRules} The picture is {brief.ImageStyle}."
            : $"{SparkBriefs.Rules}\n\n{brief.Instructions}";

        var request = new GenerateContentRequest(
            SystemInstruction: new Content([new Part(instructions)]),
            Contents: [new Content([new Part(prompt)], Role: "user")],
            // The cap is roomy because thinking counts toward it. Google advises against changing Gemini 3's temperature.
            GenerationConfig: new GenerationConfig(
                MaxOutputTokens: 4096,
                ResponseMimeType: "application/json",
                ResponseSchema: brief.HasImage ? DraftWithImageSchema : DraftSchema));

        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
        deadline.CancelAfter(LongestDraft);
        await using var pieces = StreamAsync(request, deadline.Token).GetAsyncEnumerator(CancellationToken.None);
        var json = "";
        var begun = false;
        while (await NextAsync(pieces, begun, ct))
        {
            json += pieces.Current;
            // Closing the text it's in the middle of makes it readable. When that isn't where it stopped, the next piece will do.
            if (Read(json + "\"}", brief) is { } soFar)
            {
                begun = true;
                yield return soFar;
            }
        }

        if (Read(json, brief) is { } whole)
        {
            yield return whole with { Finished = true };
        }
        else if (!begun)
        {
            throw AiErrors.Unavailable();
        }
    }

    private async IAsyncEnumerable<string> StreamAsync(
        GenerateContentRequest request, [EnumeratorCancellation] CancellationToken ct)
    {
        var model = Uri.EscapeDataString(options.Value.Model);
        using var message = new HttpRequestMessage(HttpMethod.Post, $"v1beta/models/{model}:streamGenerateContent?alt=sse")
        {
            Content = JsonContent.Create(request, options: Json),
        };
        message.Headers.Add("x-goog-api-key", options.Value.ApiKey);
        using var response = await http.SendAsync(message, HttpCompletionOption.ResponseHeadersRead, ct);
        response.EnsureSuccessStatusCode();

        await using var body = await response.Content.ReadAsStreamAsync(ct);
        var answers = SseParser.Create(body, (_, data) => JsonSerializer.Deserialize<GenerateContentResponse>(data, Json));
        await foreach (var answer in answers.EnumerateAsync(ct))
        {
            var candidate = answer.Data?.Candidates?.FirstOrDefault();
            if (answer.Data?.PromptFeedback?.BlockReason is not null
                || candidate?.FinishReason is "SAFETY" or "PROHIBITED_CONTENT" or "BLOCKLIST")
            {
                throw AiErrors.Declined();
            }

            if (candidate?.FinishReason is { } reason and not "STOP")
            {
                throw new IOException($"Gemini stopped early: {reason}");
            }

            yield return string.Concat(candidate?.Content?.Parts?.Select(part => part.Text) ?? []);
        }
    }

    /// <summary>Apart from the loop, since C# can't yield from a try that has a catch.</summary>
    /// <param name="begun">True once some of the answer has been sent, when it's too late for an error.</param>
    private async Task<bool> NextAsync(IAsyncEnumerator<string> pieces, bool begun, CancellationToken ct)
    {
        try
        {
            return await pieces.MoveNextAsync();
        }
        catch (Exception ex) when (ex is HttpRequestException or IOException or JsonException
            || (ex is ApiException && begun)
            || (ex is OperationCanceledException && !ct.IsCancellationRequested))
        {
            logger.LogWarning(ex, "Gemini couldn't be reached, broke off or answered with something unreadable");
            return begun ? false : throw AiErrors.Unavailable();
        }
    }

    /// <summary>Null when it isn't the JSON asked for, or not yet.</summary>
    private static SparkDraft? Read(string json, SparkBrief brief)
    {
        try
        {
            var draft = JsonSerializer.Deserialize<DraftJson>(json, Json);
            return string.IsNullOrWhiteSpace(draft?.Body)
                ? null
                : new SparkDraft(
                    Clip(draft.Body, InputLimits.PostBodyMaxLength),
                    brief.HasImage && !string.IsNullOrWhiteSpace(draft.ImagePrompt)
                        ? Clip(draft.ImagePrompt, InputLimits.AiPromptMaxLength)
                        : null);
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static string Clip(string text, int maxLength)
    {
        text = text.Trim();
        return text.Length <= maxLength ? text : Excerpt.Of(text[..maxLength]);
    }

    private sealed record GenerateContentRequest(
        Content SystemInstruction, IReadOnlyList<Content> Contents, GenerationConfig GenerationConfig);

    private sealed record Content(IReadOnlyList<Part>? Parts, string? Role = null);

    private sealed record Part(string? Text);

    private sealed record GenerationConfig(int MaxOutputTokens, string ResponseMimeType, object ResponseSchema);

    private sealed record GenerateContentResponse(IReadOnlyList<Candidate>? Candidates, PromptFeedback? PromptFeedback);

    private sealed record Candidate(Content? Content, string? FinishReason);

    private sealed record PromptFeedback(string? BlockReason);

    private sealed record DraftJson(string? Body, string? ImagePrompt);
}
