using Sparks.Api.Users.Data;

namespace Sparks.Api.Auth.Data;

public class SessionEntity
{
    public long Id { get; set; }

    public long UserId { get; set; }
    public UserEntity User { get; set; } = null!;

    public string? UserAgent { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime LastSeenAt { get; set; }

    /// <summary>
    /// Set by sign-out, here or from another device, by a new password and by a replayed refresh token.
    /// </summary>
    public DateTime? RevokedAt { get; set; }

    public ICollection<RefreshTokenEntity> RefreshTokens { get; } = [];
}
