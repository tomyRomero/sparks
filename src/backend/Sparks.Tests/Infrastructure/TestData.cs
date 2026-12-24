using Sparks.Api.Posts.Data;
using Sparks.Api.Users.Data;

namespace Sparks.Tests.Infrastructure;

/// <summary>Generates the values that must be unique, since every test shares one database.</summary>
internal static class TestData
{
    public static string UniqueUsername() => $"user_{Guid.NewGuid():N}"[..24];

    /// <summary>Can't sign in, since its hash is a placeholder.</summary>
    public static UserEntity User(string? username = null)
    {
        username ??= UniqueUsername();
        return new UserEntity
        {
            Username = username,
            DisplayName = "Test User",
            Email = $"{username}@example.test",
            PasswordHash = "not-a-real-hash",
            CreatedAt = DateTime.UtcNow,
        };
    }

    public static PostEntity Post(UserEntity author, SparkKind kind = SparkKind.Regular) => new()
    {
        Author = author,
        Kind = kind,
        Body = "A test spark.",
        CreatedAt = DateTime.UtcNow,
    };
}
