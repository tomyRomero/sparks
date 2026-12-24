using System.ComponentModel.DataAnnotations;
using Sparks.Api.Common.Constants;

namespace Sparks.Api.Auth.Models;

public sealed record LoginRequest
{
    [Required, StringLength(InputLimits.EmailMaxLength)]
    public string Identifier { get; init; } = string.Empty;

    // Only a sanity cap. A stricter rule here would hint at the password policy.
    [Required, StringLength(1024)]
    public string Password { get; init; } = string.Empty;
}
