namespace Sparks.Api.Auth.Data;

/// <summary>Only the hash is stored. The token itself lives in the member's cookie.</summary>
public class RefreshTokenEntity
{
    public long Id { get; set; }

    public long SessionId { get; set; }
    public SessionEntity Session { get; set; } = null!;

    public required string TokenHash { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }

    /// <summary>Set when the token is rotated or its session ends.</summary>
    public DateTime? RevokedAt { get; set; }

    /// <summary>
    /// Set by rotation. Until the successor is used, this token can be rotated again, in case the reply was lost.
    /// </summary>
    public long? ReplacedById { get; set; }
    public RefreshTokenEntity? ReplacedBy { get; set; }
}
