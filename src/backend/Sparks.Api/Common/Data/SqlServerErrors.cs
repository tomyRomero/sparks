using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Sparks.Api.Common.Data;

internal static class SqlServerErrors
{
    /// <summary>2601 is a unique index, 2627 a primary key or unique constraint.</summary>
    public static bool IsUniqueViolation(this DbUpdateException ex) =>
        ex.InnerException is SqlException { Number: 2601 or 2627 };

    /// <summary>Check constraints raise 547 too. On a table without one, a row it points at was just deleted.</summary>
    public static bool IsForeignKeyViolation(this DbUpdateException ex) =>
        ex.InnerException is SqlException { Number: 547 };
}
