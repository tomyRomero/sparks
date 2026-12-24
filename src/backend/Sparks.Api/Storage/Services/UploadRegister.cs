using Microsoft.EntityFrameworkCore;
using Sparks.Api.Common.Data;
using Sparks.Api.Storage.Data;

namespace Sparks.Api.Storage.Services;

/// <summary>The only place that deletes pictures. A file without a row in this database is left alone.</summary>
public sealed class UploadRegister(
    SparksDbContext db, IFileStorage storage, TimeProvider time, ILogger<UploadRegister> logger)
{
    /// <summary>Long enough for a spark being written to keep its picture.</summary>
    private static readonly TimeSpan KeepUnusedFor = TimeSpan.FromDays(1);

    public async Task RecordAsync(string key, int width, int height, CancellationToken ct)
    {
        db.Uploads.Add(new UploadEntity
        {
            Key = key,
            Width = width,
            Height = height,
            CreatedAt = time.GetUtcNow().UtcDateTime,
        });
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Call it in the transaction that starts using the image. False when it's in use already or unknown.
    /// </summary>
    public async Task<bool> ClaimAsync(string key, CancellationToken ct)
    {
        DateTime? now = time.GetUtcNow().UtcDateTime;
        return await db.Uploads
            .Where(upload => upload.Key == key && upload.ClaimedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(upload => upload.ClaimedAt, now), ct) == 1;
    }

    /// <summary>
    /// Call it in the transaction that stops using the image, then <see cref="RemoveUnusedAsync"/> once that has
    /// committed.
    /// </summary>
    public Task ReleaseAsync(string key, CancellationToken ct) =>
        db.Uploads
            .Where(upload => upload.Key == key)
            .ExecuteUpdateAsync(set => set.SetProperty(upload => upload.ClaimedAt, (DateTime?)null), ct);

    /// <summary>As <see cref="ReleaseAsync"/>, for every image the member ever stored. Returns their keys.</summary>
    public async Task<List<string>> ReleaseAllAsync(long ownerId, CancellationToken ct)
    {
        var avatars = StorageKeys.Prefix(StorageKeys.Avatars, ownerId);
        var images = StorageKeys.Prefix(StorageKeys.Images, ownerId);
        var own = db.Uploads.Where(upload => upload.Key.StartsWith(avatars) || upload.Key.StartsWith(images));
        await own.ExecuteUpdateAsync(set => set.SetProperty(upload => upload.ClaimedAt, (DateTime?)null), ct);
        return await own.Select(upload => upload.Key).ToListAsync(ct);
    }

    /// <summary>A failure is only logged. The row stays, and the next sweep tries again.</summary>
    public async Task RemoveUnusedAsync(string key)
    {
        try
        {
            await db.InTransactionAsync(
                async () =>
                {
                    // The row goes first, which holds off a claim until the file is gone too.
                    if (await db.Uploads.Where(upload => upload.Key == key && upload.ClaimedAt == null).ExecuteDeleteAsync() == 1)
                    {
                        await storage.DeleteAsync(key, CancellationToken.None);
                    }
                },
                CancellationToken.None);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Couldn't delete {Key}; the upload sweep will retry", key);
        }
    }

    /// <summary>Cleans up pictures for sparks that were never shared, and files whose delete failed.</summary>
    public async Task SweepAsync(CancellationToken ct)
    {
        var cutoff = (time.GetUtcNow() - KeepUnusedFor).UtcDateTime;
        var unused = await db.Uploads
            .Where(upload => upload.ClaimedAt == null && upload.CreatedAt <= cutoff)
            .Select(upload => upload.Key)
            .ToListAsync(ct);
        foreach (var key in unused)
        {
            ct.ThrowIfCancellationRequested();
            await RemoveUnusedAsync(key);
        }
    }
}
