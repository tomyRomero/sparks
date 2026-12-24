using System.Runtime.CompilerServices;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Sparks.Api.Ai.Data;
using Sparks.Api.Common.Data;
using Sparks.Api.Posts.Data;
using Sparks.Api.Storage.Models;
using Sparks.Api.Storage.Services;

namespace Sparks.Api.Ai.Services;

/// <summary>Nothing is posted here. The member edits the draft and posts it like any other spark.</summary>
public sealed class AiService(
    SparksDbContext db,
    ISparkWriter writer,
    IImageGenerator painter,
    ImageUploadService images,
    IOptions<AiOptions> options,
    TimeProvider time)
{
    public async IAsyncEnumerable<SparkDraft> DraftAsync(
        long userId, SparkKind kind, string prompt, [EnumeratorCancellation] CancellationToken ct)
    {
        if (kind == SparkKind.Regular)
        {
            throw AiErrors.NotAnAiKind();
        }

        await SpendAsync(userId, ct);
        await foreach (var draft in writer.DraftAsync(kind, prompt.Trim(), ct))
        {
            yield return draft;
        }
    }

    public async Task<UploadedImage> PaintAsync(long userId, string prompt, CancellationToken ct)
    {
        await SpendAsync(userId, ct);
        var bytes = await painter.GenerateAsync(prompt.Trim(), ct);
        await using var content = new MemoryStream(bytes, writable: false);
        // Keep it even if the member has gone. It's painted and paid for.
        var key = await images.SaveAsync(content, ImageUse.Post, userId, CancellationToken.None);
        return new UploadedImage(key, FileUrls.Of(key)!);
    }

    /// <summary>When either limit refuses, neither count goes up.</summary>
    private Task SpendAsync(long userId, CancellationToken ct) =>
        db.InTransactionAsync(
            async () =>
            {
                var now = time.GetUtcNow().UtcDateTime;
                var untilTomorrow = now.Date.AddDays(1) - now;
                if (!await TakeAsync(now, userId, options.Value.DailyPerMember, ct))
                {
                    throw AiErrors.MemberDaySpent(untilTomorrow);
                }

                if (!await TakeAsync(now, AiUsageEntity.Everyone, options.Value.DailyForEveryone, ct))
                {
                    throw AiErrors.DaySpent(untilTomorrow);
                }
            },
            ct);

    /// <summary>In one statement. As a read and a write, two requests at once could both take the last one.</summary>
    private async Task<bool> TakeAsync(DateTime now, long memberId, int limit, CancellationToken ct) =>
        await db.Database.ExecuteSqlAsync(
            $"""
            MERGE ai_usage WITH (HOLDLOCK) AS usage
            USING (VALUES ({DateOnly.FromDateTime(now)}, {memberId})) AS taken (day, member_id)
                ON usage.day = taken.day AND usage.member_id = taken.member_id
            WHEN MATCHED AND usage.used < {limit} THEN UPDATE SET used = usage.used + 1
            WHEN NOT MATCHED THEN INSERT (day, member_id, used) VALUES (day, member_id, 1);
            """,
            ct) == 1;
}
