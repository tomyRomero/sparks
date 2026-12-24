using System.ComponentModel.DataAnnotations;

namespace Sparks.Api.Presence;

public sealed class PresenceOptions
{
    public const string SectionName = "Presence";

    /// <summary>A reload or a reconnect shouldn't read as leaving.</summary>
    [Range(typeof(TimeSpan), "00:00:00", "00:10:00")]
    public TimeSpan OfflineAfter { get; set; } = TimeSpan.FromSeconds(15);

    [Range(typeof(TimeSpan), "00:00:00.010", "00:01:00")]
    public TimeSpan SweepEvery { get; set; } = TimeSpan.FromSeconds(5);
}
