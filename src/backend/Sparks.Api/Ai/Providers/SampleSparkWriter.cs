using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Text;
using Sparks.Api.Ai.Services;
using Sparks.Api.Posts.Data;

namespace Sparks.Api.Ai.Providers;

/// <summary>The same prompt always gets the same draft. Tests and screenshots rely on it.</summary>
public sealed class SampleSparkWriter : ISparkWriter
{
    private static readonly TimeSpan FirstWordAfter = TimeSpan.FromMilliseconds(600);
    private static readonly TimeSpan EachWordAfter = TimeSpan.FromMilliseconds(50);

    private static readonly Dictionary<SparkKind, string[]> Drafts = new()
    {
        [SparkKind.MovieScript] =
        [
            "Title: The Last Signal\n\nWhen a lighthouse keeper (a lead with a stubborn streak) picks up a " +
            "radio message that shouldn’t exist, she and a sceptical engineer (a comic actor playing it straight) " +
            "race an oncoming storm to find who sent it, and why it is addressed to her. As the night closes in, " +
            "the signal starts answering back.",
            "Title: Lost Property\n\nThe clerk at a bus station’s lost and found (someone dry and patient) is " +
            "handed a suitcase with her own name on the tag and next Tuesday’s date on the ticket. She and the " +
            "driver who found it (a talker who can also listen) have six days to learn who packed it.",
        ],
        [SparkKind.BookPlot] =
        [
            "Title: Where the Atlas Stops\n\nMira inherits her father’s unfinished maps and finds a coast " +
            "that no ship has ever charted. To finish his last map she must sail to it, and learn why every " +
            "sailor who went before came home with blank pages.",
            "Title: Salt and Static\n\nIn a seaside town where the radio only plays the future, a teenage DJ " +
            "hears her own obituary, dated three weeks away. She has until then to change the song.",
        ],
        [SparkKind.Artwork] =
        [
            "Title: Tide Clock\n\nOil on linen. A kitchen clock half-sunk in a calm sea at dawn, its hands made " +
            "of driftwood, gulls resting on the numbers. It leaves the quiet feeling of time that has stopped " +
            "rushing.",
            "Title: Borrowed Light\n\nCut paper and gold leaf. A city skyline built from folded letters, every " +
            "window lit from behind.",
        ],
        [SparkKind.Fashion] =
        [
            "A long charcoal wool coat with a sharp shoulder and a lining of hand-printed tide charts, over a " +
            "sea-glass green knit and wide trousers. Inspired by harbour workers at first light.",
            "A cropped jacket in recycled sailcloth with brass eyelets, a pleated midi skirt in storm grey and " +
            "rope-soled boots. Made for a wet deck and fine on a dry street.",
        ],
        [SparkKind.Photography] =
        [
            "A lone cyclist crossing a rain-soaked bridge at blue hour, city lights smeared in the puddles. " +
            "Shot at 35mm from low down, with a slow shutter turning the traffic into ribbons of red and white.",
            "An old fisherman mending nets in a doorway, lit only by the sun sliding through a gap in the " +
            "roof. 85mm, shallow focus, dust hanging in the light.",
        ],
        [SparkKind.Haiku] =
        [
            "Autumn wind at dusk\nthe streetlights blink awake one\nby one, like a thought",
            "Rain on the window\na cat counts every droplet\nthen falls fast asleep",
        ],
        [SparkKind.Quote] =
        [
            "Most of what I know, I learned by asking twice.",
            "Finish the small thing first. The big one will still be there.",
        ],
        [SparkKind.Joke] =
        [
            "I bought a second-hand diary.\n\nIt turns out I had a wonderful 1987.",
            "The app says I should talk to my fern every day.\n\nWe haven’t spoken since my holiday.",
        ],
        [SparkKind.Aphorism] =
        [
            "A bad first draft is still a first draft.",
            "The shortest way to a good idea is a long walk.",
        ],
    };

    private static readonly Dictionary<SparkKind, string> ImagePrompts = new()
    {
        [SparkKind.MovieScript] = "A cinematic poster: a lone figure on a rocky coast at night, a lighthouse beam cutting through storm clouds.",
        [SparkKind.BookPlot] = "An illustrated book cover: a small sailing boat on a glassy sea under a sky full of hand-drawn map lines.",
        [SparkKind.Artwork] = "A surreal oil painting of a clock sinking into a calm sea at dawn, gulls resting on its numbers.",
        [SparkKind.Fashion] = "A fashion editorial photo on a foggy harbour: a model in a long charcoal coat with a patterned lining.",
        [SparkKind.Photography] = "A cyclist crossing a rain-soaked bridge at blue hour, city lights reflected in puddles, long exposure.",
    };

    /// <summary>Word by word, at about the pace of a real one.</summary>
    public async IAsyncEnumerable<SparkDraft> DraftAsync(
        SparkKind kind, string prompt, [EnumeratorCancellation] CancellationToken ct)
    {
        var drafts = Drafts[kind];
        var body = drafts[Pick(prompt, drafts.Length)];
        await Task.Delay(FirstWordAfter, ct);
        for (var end = body.IndexOf(' '); end > 0; end = body.IndexOf(' ', end + 1))
        {
            yield return new SparkDraft(body[..end], ImagePrompt: null);
            await Task.Delay(EachWordAfter, ct);
        }

        yield return new SparkDraft(body, ImagePrompts.GetValueOrDefault(kind), Finished: true);
    }

    private static int Pick(string prompt, int count) =>
        SHA256.HashData(Encoding.UTF8.GetBytes(prompt))[0] % count;
}
