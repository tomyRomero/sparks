namespace Sparks.Api.Auth.Services;

public static class Passwords
{
    private const int WorkFactor = 12;

    /// <summary>Stands in when there's no such account, to make that refusal take as long as a wrong password.</summary>
    private static readonly Lazy<string> UnknownAccountHash =
        new(() => BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString(), WorkFactor));

    public static string Hash(string password) => BCrypt.Net.BCrypt.HashPassword(password, WorkFactor);

    /// <summary>A null hash (no such account) still costs a full check.</summary>
    public static bool Verify(string password, string? hash)
    {
        if (hash is null)
        {
            BCrypt.Net.BCrypt.Verify(password, UnknownAccountHash.Value);
            return false;
        }

        return BCrypt.Net.BCrypt.Verify(password, hash);
    }
}
