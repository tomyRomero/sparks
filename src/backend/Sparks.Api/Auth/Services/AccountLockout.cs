using Microsoft.Extensions.Caching.Memory;

namespace Sparks.Api.Auth.Services;

/// <summary>
/// Counted per account and address. By account alone, anyone could lock a member out. In memory, with a size limit in
/// case someone floods it with made-up names.
/// </summary>
public sealed class AccountLockout(TimeProvider time) : IDisposable
{
    public const int AttemptThreshold = 5;

    public static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    private const int MaxTrackedKeys = 100_000;

    private static readonly TimeSpan AttemptWindow = TimeSpan.FromMinutes(15);

    private readonly MemoryCache _entries = new(new MemoryCacheOptions { SizeLimit = MaxTrackedKeys });

    /// <summary>
    /// Counts whether or not an account has the name. The address goes first because it has no spaces, which keeps every
    /// key distinct.
    /// </summary>
    public static string Key(string name, string? address) => $"{address} {name}".ToLowerInvariant();

    /// <summary>How long the lock still holds, or null when there's none.</summary>
    public TimeSpan? Check(string key)
    {
        if (!_entries.TryGetValue(key, out Entry? entry) || entry is null)
        {
            return null;
        }

        lock (entry)
        {
            return LockLeft(entry, time.GetUtcNow());
        }
    }

    /// <summary>As <see cref="Check"/>, with this failure counted.</summary>
    public TimeSpan? RecordFailure(string key)
    {
        var now = time.GetUtcNow();
        var entry = _entries.GetOrCreate(key, cacheEntry =>
        {
            cacheEntry.Size = 1;
            // Only for eviction. The times in the entry decide the outcome.
            cacheEntry.SlidingExpiration = AttemptWindow + LockoutDuration;
            return new Entry { WindowEndsAt = now + AttemptWindow };
        })!;

        lock (entry)
        {
            if (LockLeft(entry, now) is { } left)
            {
                return left;
            }

            // The window is fixed. It doesn't slide forward with each attempt.
            if (now >= entry.WindowEndsAt)
            {
                entry.Failures = 0;
                entry.WindowEndsAt = now + AttemptWindow;
            }

            entry.Failures++;
            if (entry.Failures >= AttemptThreshold)
            {
                entry.LockedUntil = now + LockoutDuration;
                entry.Failures = 0;
            }

            return LockLeft(entry, now);
        }
    }

    public void Clear(string key) => _entries.Remove(key);

    /// <summary>For every address the account was locked from.</summary>
    public void ClearEverywhere(string name)
    {
        var ending = Key(name, address: null);
        foreach (var key in _entries.Keys.Cast<string>().Where(key => key.EndsWith(ending, StringComparison.Ordinal)))
        {
            _entries.Remove(key);
        }
    }

    public void Dispose() => _entries.Dispose();

    private static TimeSpan? LockLeft(Entry entry, DateTimeOffset now) =>
        entry.LockedUntil > now ? entry.LockedUntil - now : null;

    private sealed class Entry
    {
        public int Failures { get; set; }
        public DateTimeOffset WindowEndsAt { get; set; }
        public DateTimeOffset? LockedUntil { get; set; }
    }
}
