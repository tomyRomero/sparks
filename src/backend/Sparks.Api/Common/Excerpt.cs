namespace Sparks.Api.Common;

public static class Excerpt
{
    /// <summary>
    /// Cutting a text at a length can split an emoji, which is two characters. SqlClient reads the half as U+FFFD, and
    /// this drops it.
    /// </summary>
    public static string Of(string cut) =>
        cut.Length > 0 && (char.IsHighSurrogate(cut[^1]) || cut[^1] == '\uFFFD') ? cut[..^1] : cut;
}
