using Sparks.Api.Users.Data;

namespace Sparks.Api.Auth.Data;

/// <summary>Only the hash is stored. The token itself exists only in the email.</summary>
public class PasswordResetTokenEntity
{
    public long Id { get; set; }

    public long UserId { get; set; }
    public UserEntity User { get; set; } = null!;

    public required string TokenHash { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }

    /// <summary>Set when the link is used, or when a newer one replaces it.</summary>
    public DateTime? UsedAt { get; set; }
}
