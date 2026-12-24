using System.ComponentModel.DataAnnotations;

namespace Sparks.Api.Common.Models;

public record PageRequest
{
    public const int DefaultLimit = 20;
    public const int MaxLimit = 50;

    [StringLength(200)]
    public string? Cursor { get; init; }

    [Range(1, MaxLimit)]
    public int Limit { get; init; } = DefaultLimit;
}

public sealed record CursorPage<T>(IReadOnlyList<T> Items, string? NextCursor);

public static class CursorPage
{
    /// <summary>
    /// <paramref name="fetched"/> holds one more than the limit when there's another page, and
    /// <paramref name="keyOf"/> is what the list is ordered by.
    /// </summary>
    public static CursorPage<T> From<T>(IReadOnlyList<T> fetched, int limit, Func<T, long[]> keyOf)
    {
        if (fetched.Count <= limit)
        {
            return new CursorPage<T>(fetched, null);
        }

        var items = fetched.Take(limit).ToList();
        return new CursorPage<T>(items, OpaqueCursor.Encode(keyOf(items[^1])));
    }
}
