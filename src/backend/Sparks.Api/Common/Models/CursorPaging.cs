using Sparks.Api.Common.Data;

namespace Sparks.Api.Common.Models;

/// <summary>
/// Fetches one row more than the limit, which tells <see cref="CursorPage.From"/> whether there's another page.
/// </summary>
public static class CursorPaging
{
    public static IQueryable<T> NewestFirst<T>(this IQueryable<T> rows, PageRequest page)
        where T : class, IHasId
    {
        if (page.Cursor is not null)
        {
            var last = OpaqueCursor.Decode(page.Cursor, partCount: 1)[0];
            rows = rows.Where(row => row.Id < last);
        }

        return rows.OrderByDescending(row => row.Id).Take(page.Limit + 1);
    }

    public static IQueryable<T> OldestFirst<T>(this IQueryable<T> rows, PageRequest page)
        where T : class, IHasId
    {
        if (page.Cursor is not null)
        {
            var last = OpaqueCursor.Decode(page.Cursor, partCount: 1)[0];
            rows = rows.Where(row => row.Id > last);
        }

        return rows.OrderBy(row => row.Id).Take(page.Limit + 1);
    }
}
