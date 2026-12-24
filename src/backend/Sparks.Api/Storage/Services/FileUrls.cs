namespace Sparks.Api.Storage.Services;

/// <summary>The website passes the same path on. A URL in a response works from either origin.</summary>
public static class FileUrls
{
    public const string RoutePrefix = "files";

    public static string? Of(string? key) => key is null ? null : $"/{RoutePrefix}/{key}";
}
