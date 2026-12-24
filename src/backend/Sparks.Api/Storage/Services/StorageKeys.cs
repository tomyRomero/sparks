using System.Globalization;
using System.Text.RegularExpressions;

namespace Sparks.Api.Storage.Services;

/// <summary>
/// Keys look like <c>avatars/42/3f9c...e1.webp</c>. The owner id keeps members from attaching each other's uploads.
/// </summary>
public static partial class StorageKeys
{
    public const string Avatars = "avatars";
    public const string Images = "images";

    public static string New(string folder, long ownerId, ImageFormat format) =>
        $"{Prefix(folder, ownerId)}{Guid.NewGuid():N}.{format.Extension()}";

    public static string Prefix(string folder, long ownerId) =>
        string.Create(CultureInfo.InvariantCulture, $"{folder}/{ownerId}/");

    /// <summary>Only a key of the shape <see cref="New"/> gives is safe to use as a path.</summary>
    public static bool IsValid(string key) => KeyPattern().IsMatch(key);

    public static bool BelongsTo(string key, string folder, long ownerId) =>
        IsValid(key) && key.StartsWith(Prefix(folder, ownerId), StringComparison.Ordinal);

    public static string ContentType(string key) => Path.GetExtension(key) switch
    {
        ".png" => ImageFormat.Png.ContentType(),
        ".jpg" => ImageFormat.Jpeg.ContentType(),
        ".gif" => ImageFormat.Gif.ContentType(),
        ".webp" => ImageFormat.WebP.ContentType(),
        _ => throw new ArgumentException("Not a storage key.", nameof(key)),
    };

    [GeneratedRegex(@"^(avatars|images)/[1-9][0-9]{0,18}/[0-9a-f]{32}\.(png|jpg|gif|webp)$")]
    private static partial Regex KeyPattern();
}
