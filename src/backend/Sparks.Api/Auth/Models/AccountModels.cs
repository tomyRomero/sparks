using System.ComponentModel.DataAnnotations;
using Sparks.Api.Common.Constants;
using Sparks.Api.Common.Validation;

namespace Sparks.Api.Auth.Models;

public sealed record ChangePasswordRequest
{
    [Required, StringLength(1024)]
    public string CurrentPassword { get; init; } = string.Empty;

    [Required, MinLength(InputLimits.PasswordMinLength), MaxUtf8Bytes(InputLimits.PasswordMaxBytes)]
    public string NewPassword { get; init; } = string.Empty;
}

public sealed record DeleteAccountRequest
{
    [Required, StringLength(1024)]
    public string Password { get; init; } = string.Empty;
}

/// <param name="Current">The one asking.</param>
public sealed record SessionResponse(long Id, string? UserAgent, DateTime LastSeenAt, bool Current);
