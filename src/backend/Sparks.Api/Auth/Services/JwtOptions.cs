using System.ComponentModel.DataAnnotations;

namespace Sparks.Api.Auth.Services;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    /// <summary>At least 256 bits. From user-secrets locally, <c>Jwt__Secret</c> when deployed.</summary>
    [Required, MinLength(32)]
    public string Secret { get; set; } = string.Empty;

    [Required]
    public string Issuer { get; set; } = "sparks-api";

    [Required]
    public string Audience { get; set; } = "sparks-web";

    public TimeSpan AccessTokenLifetime { get; set; } = TimeSpan.FromMinutes(30);

    /// <summary>A session ends after this long without a refresh.</summary>
    public TimeSpan RefreshTokenLifetime { get; set; } = TimeSpan.FromDays(30);

    /// <summary>
    /// A server-rendered page can send several requests with the same cookie at once, and only one wins the rotation.
    /// </summary>
    public TimeSpan RotationGracePeriod { get; set; } = TimeSpan.FromSeconds(30);
}
