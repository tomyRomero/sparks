using System.ComponentModel.DataAnnotations;
using System.Text;

namespace Sparks.Api.Common.Validation;

/// <summary>For values whose consumer counts bytes, as BCrypt does.</summary>
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter)]
public sealed class MaxUtf8BytesAttribute(int maxBytes)
    : ValidationAttribute($"The {{0}} field must be at most {maxBytes} bytes.")
{
    public int MaxBytes { get; } = maxBytes;

    public override bool IsValid(object? value) =>
        value is not string text || Encoding.UTF8.GetByteCount(text) <= MaxBytes;
}
