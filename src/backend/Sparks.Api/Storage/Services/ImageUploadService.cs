namespace Sparks.Api.Storage.Services;

public sealed class ImageUploadService(UploadRegister uploads, IFileStorage storage)
{
    public async Task<string> SaveAsync(IFormFile file, ImageUse use, long ownerId, CancellationToken ct)
    {
        if (file.Length == 0)
        {
            throw StorageErrors.EmptyFile();
        }

        if (file.Length > use.MaxBytes)
        {
            throw StorageErrors.ImageTooLarge(use.MaxBytes);
        }

        await using var content = file.OpenReadStream();
        return await SaveAsync(content, use, ownerId, ct);
    }

    /// <summary>The bytes say what an image is, never a file name or a declared type.</summary>
    public async Task<string> SaveAsync(Stream content, ImageUse use, long ownerId, CancellationToken ct)
    {
        var image = await ImageRedrawer.RedrawAsync(content, use.MaxSide, ct);
        var key = StorageKeys.New(use.Folder, ownerId, image.Format);

        // Recorded first, since a file without a row would never be cleaned up.
        await uploads.RecordAsync(key, image.Width, image.Height, ct);
        await storage.SaveAsync(key, new MemoryStream(image.Bytes, writable: false), ct);
        return key;
    }
}
