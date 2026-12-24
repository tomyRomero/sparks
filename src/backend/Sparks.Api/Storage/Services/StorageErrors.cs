using Sparks.Api.Common.Errors;

namespace Sparks.Api.Storage.Services;

internal static class StorageErrors
{
    public static ApiException FileNotFound() =>
        ApiException.NotFound("FILE_NOT_FOUND", "That file doesn’t exist.");

    public static ApiException EmptyFile() =>
        ApiException.BadRequest("EMPTY_FILE", "That file is empty.");

    public static ApiException ImageTooLarge(long maxBytes) =>
        ApiException.BadRequest("IMAGE_TOO_LARGE", $"Pictures can be up to {maxBytes / (1024 * 1024)} MB.");

    public static ApiException UnsupportedImage() =>
        ApiException.BadRequest("UNSUPPORTED_IMAGE", "Pictures must be PNG, JPEG, GIF or WebP.");

    public static ApiException UnreadableImage() =>
        ApiException.BadRequest("UNREADABLE_IMAGE", "That picture can’t be read. The file may be damaged.");

    public static ApiException TooManyPixels(long maxPixels) =>
        ApiException.BadRequest("IMAGE_TOO_LARGE", $"Pictures can be up to {maxPixels / 1_000_000} megapixels.");
}
