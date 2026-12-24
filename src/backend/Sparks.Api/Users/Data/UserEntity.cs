using Sparks.Api.Common.Data;

namespace Sparks.Api.Users.Data;

public class UserEntity : IHasId
{
    public long Id { get; set; }

    public required string Username { get; set; }

    public required string DisplayName { get; set; }

    /// <summary>Never shown publicly.</summary>
    public required string Email { get; set; }

    public required string PasswordHash { get; set; }

    public string? Bio { get; set; }

    public string? AvatarKey { get; set; }

    public DateTime CreatedAt { get; set; }

    /// <summary>Activity after this is unread.</summary>
    public DateTime? ActivityReadAt { get; set; }

    /// <summary>
    /// When the last connection closed, or opened while they're online. Who's online now is only kept in memory.
    /// </summary>
    public DateTime? LastSeenAt { get; set; }
}
