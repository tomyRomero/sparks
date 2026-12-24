namespace Sparks.Api.Ai.Data;

/// <summary>In the database, where a restart can't reset the day's count.</summary>
public class AiUsageEntity
{
    /// <summary>The member id that everyone's shared count is kept under.</summary>
    public const long Everyone = 0;

    public DateOnly Day { get; set; }
    public long MemberId { get; set; }
    public int Used { get; set; }
}
