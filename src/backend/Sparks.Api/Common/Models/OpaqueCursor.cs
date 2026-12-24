using System.Buffers.Text;
using System.Globalization;
using System.Text;
using Sparks.Api.Common.Errors;

namespace Sparks.Api.Common.Models;

/// <summary>The sort key of a page's last item, encoded so clients don't build their own.</summary>
public static class OpaqueCursor
{
    public static string Encode(params long[] parts) =>
        Base64Url.EncodeToString(Encoding.ASCII.GetBytes(string.Join('.', parts)));

    /// <summary>Refuses anything this API didn't give out.</summary>
    public static long[] Decode(string cursor, int partCount)
    {
        if (!Base64Url.IsValid(cursor))
        {
            throw Invalid();
        }

        var texts = Encoding.ASCII.GetString(Base64Url.DecodeFromChars(cursor)).Split('.');
        var parts = new long[partCount];
        if (texts.Length != partCount
            || texts.Where((text, i) => !long.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out parts[i])).Any())
        {
            throw Invalid();
        }

        return parts;
    }

    public static DateTime ToTime(long ticks) =>
        ticks <= DateTime.MaxValue.Ticks ? new DateTime(ticks, DateTimeKind.Utc) : throw Invalid();

    private static ApiException Invalid() =>
        ApiException.BadRequest("INVALID_CURSOR", "That cursor didn’t come from this API.");
}
