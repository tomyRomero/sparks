using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Sparks.Api.Common.Data;

/// <summary><c>datetime2</c> has no time zone. In JSON, only values marked UTC get their Z.</summary>
public sealed class UtcDateTimeConverter() : ValueConverter<DateTime, DateTime>(
    value => value.Kind == DateTimeKind.Local ? value.ToUniversalTime() : value,
    value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
