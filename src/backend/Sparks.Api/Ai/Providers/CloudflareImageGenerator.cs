using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.Extensions.Options;
using Sparks.Api.Ai.Services;
using Sparks.Api.Storage.Services;

namespace Sparks.Api.Ai.Providers;

/// <summary>The image comes back as base64 in a JSON envelope.</summary>
public sealed class CloudflareImageGenerator(
    HttpClient http, IOptions<CloudflareAiOptions> options, ILogger<CloudflareImageGenerator> logger) : IImageGenerator
{
    public const string BaseAddress = "https://api.cloudflare.com/";

    /// <summary>What FLUX.1 schnell is made for. Each step costs part of the day's free allowance.</summary>
    private const int Steps = 4;

    public async Task<byte[]> GenerateAsync(string prompt, CancellationToken ct)
    {
        var settings = options.Value;
        var path = $"client/v4/accounts/{Uri.EscapeDataString(settings.AccountId)}/ai/run/{settings.Model}";
        using var message = new HttpRequestMessage(HttpMethod.Post, path)
        {
            Content = JsonContent.Create(new { prompt, steps = Steps }),
        };
        message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.ApiToken);

        RunResponse? result;
        try
        {
            using var response = await http.SendAsync(message, ct);
            if (!response.IsSuccessStatusCode)
            {
                // A prompt the safety filter flags is a 400 too. The body says which.
                var body = await response.Content.ReadAsStringAsync(ct);
                logger.LogWarning("Cloudflare Workers AI answered {StatusCode}", (int)response.StatusCode);
                throw body.Contains("NSFW", StringComparison.OrdinalIgnoreCase) ? AiErrors.Declined() : AiErrors.Unavailable();
            }

            result = await response.Content.ReadFromJsonAsync<RunResponse>(ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException
            || (ex is TaskCanceledException && !ct.IsCancellationRequested))
        {
            logger.LogWarning(ex, "Cloudflare Workers AI couldn't be reached or answered with something unreadable");
            throw AiErrors.Unavailable();
        }

        var image = Decode(result?.Result?.Image);
        if (image is null || ImageFormats.Detect(image) is null)
        {
            logger.LogWarning("Cloudflare Workers AI answered without a usable image");
            throw AiErrors.Unavailable();
        }

        return image;
    }

    private static byte[]? Decode(string? base64)
    {
        if (string.IsNullOrEmpty(base64))
        {
            return null;
        }

        try
        {
            return Convert.FromBase64String(base64);
        }
        catch (FormatException)
        {
            return null;
        }
    }

    private sealed record RunResponse(RunResult? Result, bool Success);

    private sealed record RunResult(string? Image);
}
