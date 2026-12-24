namespace Sparks.Api.Ai.Services;

public interface IImageGenerator
{
    Task<byte[]> GenerateAsync(string prompt, CancellationToken ct);
}
