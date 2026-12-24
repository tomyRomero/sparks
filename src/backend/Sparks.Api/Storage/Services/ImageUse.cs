namespace Sparks.Api.Storage.Services;

/// <param name="MaxSide">In pixels. Enough for where it's shown on a sharp screen.</param>
public sealed record ImageUse(string Folder, long MaxBytes, int MaxSide)
{
    public static readonly ImageUse Avatar = new(StorageKeys.Avatars, 2 * 1024 * 1024, MaxSide: 512);
    public static readonly ImageUse Post = new(StorageKeys.Images, MaxPostBytes, MaxSide: 2048);

    /// <summary>The largest image plus the multipart envelope. Bigger requests are cut off unread.</summary>
    public const long MaxRequestBytes = MaxPostBytes + (64 * 1024);

    private const long MaxPostBytes = 5 * 1024 * 1024;
}
