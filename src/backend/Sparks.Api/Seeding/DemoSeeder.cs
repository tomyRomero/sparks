using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.Logging.Abstractions;
using Sparks.Api.Activity.Services;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Models;
using Sparks.Api.Chat.Services;
using Sparks.Api.Common.Data;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Posts.Services;
using Sparks.Api.Realtime;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Data;
using Sparks.Api.Users.Services;

namespace Sparks.Api.Seeding;

/// <summary>
/// Two weeks of demo members, sparks, threads, likes, follows and chats for a
/// development database. Content goes through the real services, with a
/// movable clock to spread it over time.
/// </summary>
public sealed class DemoSeeder(
    SparksDbContext db,
    HybridCache cache,
    IFileStorage storage,
    ImageUploadService images,
    IHubContext<RealtimeHub, IRealtimeClient> hub,
    TimeProvider realTime,
    ILogger<DemoSeeder> logger)
{
    /// <summary>The member to sign in as: the one with unread activity and messages.</summary>
    public const string MainUsername = "nova_reyes";

    public const string MainEmail = MainUsername + EmailDomain;

    /// <summary>Reserved for tests, so no real account can have one of these addresses.</summary>
    private const string EmailDomain = "@sparks.test";

    private readonly SeedClock _clock = new(realTime.GetUtcNow());
    private ActivityNotifier Activity => new(db, hub, NullLogger<ActivityNotifier>.Instance);
    private PostNotifier Watchers => new(db, hub, NullLogger<PostNotifier>.Instance);
    private PostService Posts => new(db, cache, _clock, storage, Activity, Watchers, NullLogger<PostService>.Instance);
    private CommentService Comments => new(db, _clock, Activity, Watchers);
    private ChatService Chat => new(db, _clock, hub);
    private FollowService Follows => new(db, _clock, Activity);

    /// <summary>
    /// Who follows whom, and when: mostly in the days after everyone joined.
    /// Nova follows five of the seven, so her Following feed differs from
    /// the full one; three follow her recently, so it's in her unread activity.
    /// </summary>
    private static readonly Followed[] FollowGraph =
    [
        new("nova_reyes", "theo_park", TimeSpan.FromDays(29)),
        new("nova_reyes", "isla_novak", TimeSpan.FromDays(29) - TimeSpan.FromHours(2)),
        new("theo_park", "nova_reyes", TimeSpan.FromDays(28.5)),
        new("theo_park", "kenji_mori", TimeSpan.FromDays(28.4)),
        new("amara_okafor", "kenji_mori", TimeSpan.FromDays(28)),
        new("kenji_mori", "amara_okafor", TimeSpan.FromDays(27.9)),
        new("isla_novak", "nova_reyes", TimeSpan.FromDays(27.5)),
        new("isla_novak", "kenji_mori", TimeSpan.FromDays(27.4)),
        new("lucas_meyer", "omar_haddad", TimeSpan.FromDays(27)),
        new("omar_haddad", "lucas_meyer", TimeSpan.FromDays(26.9)),
        new("nova_reyes", "sofia_ruiz", TimeSpan.FromDays(26.5)),
        new("sofia_ruiz", "nova_reyes", TimeSpan.FromDays(26.4)),
        new("amara_okafor", "theo_park", TimeSpan.FromDays(26)),
        new("kenji_mori", "theo_park", TimeSpan.FromDays(25.5)),
        new("nova_reyes", "kenji_mori", TimeSpan.FromDays(25)),
        new("lucas_meyer", "nova_reyes", TimeSpan.FromDays(24.5)),
        new("sofia_ruiz", "lucas_meyer", TimeSpan.FromDays(24)),
        new("isla_novak", "amara_okafor", TimeSpan.FromDays(23)),
        new("kenji_mori", "isla_novak", TimeSpan.FromDays(22)),
        new("amara_okafor", "isla_novak", TimeSpan.FromDays(21)),
        new("omar_haddad", "isla_novak", TimeSpan.FromDays(20)),
        new("lucas_meyer", "sofia_ruiz", TimeSpan.FromDays(18)),
        new("theo_park", "amara_okafor", TimeSpan.FromDays(16)),
        new("nova_reyes", "lucas_meyer", TimeSpan.FromDays(10)),
        new("amara_okafor", "nova_reyes", TimeSpan.FromDays(1.5)),
        new("kenji_mori", "nova_reyes", TimeSpan.FromHours(4.5)),
        new("omar_haddad", "nova_reyes", TimeSpan.FromHours(4)),
    ];

    /// <summary>Seeds once; returns false when the demo members are already there.</summary>
    public async Task<bool> RunAsync(string password, CancellationToken ct)
    {
        if (await db.Users.AnyAsync(user => user.Username == MainUsername, ct))
        {
            // Seeded by a version without follows: add them.
            if (!await db.Follows.AnyAsync(follow => follow.Follower.Username == MainUsername, ct))
            {
                await FollowAsync(ct);
                logger.LogInformation("Added follows to the demo data already in this database");
                return true;
            }

            logger.LogInformation("The demo data is already in this database");
            return false;
        }

        var passwordHash = Passwords.Hash(password);

        // Members, a month ago
        _clock.Ago(TimeSpan.FromDays(30));
        var nova = await MemberAsync(MainUsername, "Nova Reyes",
            "Screenwriter by night, barista by day. Collecting plot twists.", "nova", passwordHash, ct);
        var theo = await MemberAsync("theo_park", "Theo Park",
            "Landscape photographer. Chasing blue hour in every city.", "theo", passwordHash, ct);
        var amara = await MemberAsync("amara_okafor", "Amara Okafor",
            "Designer. Slow fashion and far too many sketchbooks.", "amara", passwordHash, ct);
        var lucas = await MemberAsync("lucas_meyer", "Lucas Meyer",
            "Backend developer who writes haiku while the build runs.", "lucas", passwordHash, ct);
        var isla = await MemberAsync("isla_novak", "Isla Novak",
            "Reader of old maps, writer of new stories.", "isla", passwordHash, ct);
        var kenji = await MemberAsync("kenji_mori", "Kenji Mori",
            "Painter. Oil, ink and the occasional coffee stain.", "kenji", passwordHash, ct);
        var sofia = await MemberAsync("sofia_ruiz", "Sofia Ruiz",
            "Stand-up on weekends. Every joke is tested on my cat first.", "sofia", passwordHash, ct);
        var omar = await MemberAsync("omar_haddad", "Omar Haddad",
            "Philosophy graduate, professional overthinker.", "omar", passwordHash, ct);

        // Two weeks of posts, each with its likes and talk. The newest lead the
        // feed, so they're the ones with pictures, of different kinds.
        _clock.Ago(TimeSpan.FromDays(13));
        var buttons = await PostAsync(amara, SparkKind.Regular,
            "Swapped every plastic button in the new collection for coconut shell. Small change, big difference.", ct);
        await LikeAsync(buttons, ct, kenji, isla);
        await TalkAsync(buttons, ct, new Line(isla, "I want the coat just for the buttons."));

        _clock.Ago(TimeSpan.FromDays(12));
        var question = await PostAsync(omar, SparkKind.Quote,
            "A question asked honestly is already half an answer.", ct, aiPrompt: "honest questions");
        await LikeAsync(question, ct, amara, lucas);
        await TalkAsync(question, ct, new Line(amara, "Is it?"));

        _clock.Ago(TimeSpan.FromDays(11));
        var codeReview = await PostAsync(lucas, SparkKind.Regular,
            "Hot take: the best code review comment is a question, not an instruction.", ct);
        await LikeAsync(codeReview, ct, sofia, theo, omar);
        await TalkAsync(codeReview, ct, new Line(omar, "Socrates would have made a great reviewer."));

        _clock.Ago(TimeSpan.FromDays(10));
        var catReview = await PostAsync(sofia, SparkKind.Joke,
            "My cat reviewed my new set.\n\nTwo stars: “Not enough tuna references.”", ct);
        await LikeAsync(catReview, ct, isla, theo, amara);
        await TalkAsync(catReview, ct, new Line(kenji, "The cat makes a fair point."));

        _clock.Ago(TimeSpan.FromDays(9));
        var buildHaiku = await PostAsync(lucas, SparkKind.Haiku,
            "Green tests at midnight\nthe coffee has gone cold, but\nthe build is still warm", ct);
        await LikeAsync(buildHaiku, ct, isla, theo, omar);
        await TalkAsync(buildHaiku, ct, new Line(sofia, "The most romantic thing a developer has ever said."));

        _clock.Ago(TimeSpan.FromDays(8));
        var autumnRail = await PostAsync(amara, SparkKind.Fashion,
            "Title: An autumn rail\n\nThe colours of wet sand: raw linen, brushed wool, and one bottle-green coat " +
            "that refuses to blend in.",
            ct, picture: "autumn-rail");
        await LikeAsync(autumnRail, ct, sofia, isla, kenji);
        await TalkAsync(autumnRail, ct, new Line(kenji, "That green coat knows exactly what it is doing."));

        _clock.Ago(TimeSpan.FromDays(7));
        var seventhTime = await PostAsync(nova, SparkKind.Haiku,
            "Script pages scattered\nthe lighthouse scene rewritten\nfor the seventh time",
            ct, aiPrompt: "rewriting the same scene again");
        await LikeAsync(seventhTime, ct, isla, sofia, lucas);
        await TalkAsync(seventhTime, ct, new Line(lucas, "Seventh time is the charm. Mine is usually the fourteenth build."));

        _clock.Ago(TimeSpan.FromDays(6.5));
        var geese = await PostAsync(isla, SparkKind.Regular,
            "Found a 1910 map of my city at a flea market. Half the streets have different names and one is " +
            "just labelled “here be geese”.", ct);
        await LikeAsync(geese, ct, omar, kenji, nova);
        await TalkAsync(geese, ct, new Line(theo, "I would move to the geese district."));

        _clock.Ago(TimeSpan.FromDays(6));
        var stillLit = await PostAsync(theo, SparkKind.Photography,
            "Title: No power, still lit\n\nA dead bulb held up to the last of the sunset. 50mm, wide open.",
            ct, picture: "still-lit");
        await LikeAsync(stillLit, ct, kenji, isla, amara, sofia);
        await TalkAsync(stillLit, ct, new Line(sofia, "I have never felt so seen by a light bulb."));

        _clock.Ago(TimeSpan.FromDays(5.5));
        var studio = await PostAsync(kenji, SparkKind.Regular,
            "Opening my studio this Saturday for the first time. Tea, paint-stained tables, and every canvas " +
            "that didn’t make it into the show.",
            ct, picture: "studio");
        await LikeAsync(studio, ct, sofia, isla, amara, theo);
        await TalkAsync(studio, ct, new Line(nova, "I’ll bring pastries."));

        _clock.Ago(TimeSpan.FromDays(5));
        var tableRead = await PostAsync(nova, SparkKind.Regular,
            "Table read next Friday! Thank you to everyone who volunteered to be the lighthouse.", ct);
        await LikeAsync(tableRead, ct, kenji, lucas, theo, sofia);
        await TalkAsync(tableRead, ct,
            new Line(sofia, "The lighthouse has been rehearsing. The lighthouse is ready."),
            new Line(nova, "Please tell the lighthouse it only has one line.", IsReply: true));

        _clock.Ago(TimeSpan.FromDays(4.5));
        var decide = await PostAsync(omar, SparkKind.Aphorism, "We don’t find time. We decide what it’s for.", ct);
        await LikeAsync(decide, ct, sofia, theo, isla, lucas);
        await TalkAsync(decide, ct,
            new Line(theo, "Printing this above my desk."),
            new Line(omar, "Print it big. It likes being big.", IsReply: true));

        _clock.Ago(TimeSpan.FromDays(4));
        var mountainLake = await PostAsync(theo, SparkKind.Photography,
            "Title: Noon on a mountain lake\n\nThe water so clear the rowing boat seems to hang above its own " +
            "shadow. 24mm, one frame.",
            ct, picture: "mountain-lake");
        await LikeAsync(mountainLake, ct, isla, kenji, omar, amara, sofia);
        await TalkAsync(mountainLake, ct,
            new Line(nova, "This looks like the opening shot of a film."),
            new Line(theo, "Then it’s yours. Credit me in the titles.", IsReply: true));

        _clock.Ago(TimeSpan.FromDays(3));
        var tideClock = await PostAsync(kenji, SparkKind.Artwork,
            "Title: Tide Clock\n\nOil on linen. A kitchen clock half-sunk in the sea at dawn, a branch of driftwood " +
            "over its shoulder and two gulls on top. The quiet feeling of time that has stopped rushing.",
            ct, aiPrompt: "time slowing down by the sea", picture: "tide-clock");
        await LikeAsync(tideClock, ct, sofia, isla, theo, amara, nova);
        await TalkAsync(tideClock, ct,
            new Line(amara, "The gulls look like they own it."),
            new Line(kenji, "They do. I only borrowed the clock.", IsReply: true));

        // Nova last opened her activity here; everything after is unread.
        await MarkActivityReadAsync(nova, ct);

        _clock.Ago(TimeSpan.FromDays(2));
        var lastSignal = await PostAsync(nova, SparkKind.MovieScript,
            "Title: The Last Signal\n\nWhen a lighthouse keeper picks up a radio station that went off air in 1962, " +
            "she and a sceptical engineer race an oncoming storm to find who is still broadcasting, and why every " +
            "song is addressed to her. As the night closes in, the signal starts answering back.",
            ct, aiPrompt: "a lighthouse keeper hears a radio station that went off air decades ago", picture: "last-signal");
        await LikeAsync(lastSignal, ct, sofia, amara, kenji, isla, theo);
        await TalkAsync(lastSignal, ct,
            new Line(theo, "The radio answering back gave me chills. Is this the short film?"),
            new Line(nova, "It is! Shooting in spring if the weather cooperates.", IsReply: true),
            new Line(isla, "I would read this as a novel too."));

        _clock.Ago(TimeSpan.FromDays(1));
        var barista = await PostAsync(sofia, SparkKind.Joke,
            "I asked the barista for something strong.\n\nShe handed me the Wi-Fi password.",
            ct, aiPrompt: "coffee shops");
        await LikeAsync(barista, ct, isla, omar, amara, lucas, kenji);
        await TalkAsync(barista, ct,
            new Line(nova, "As a barista: this is accurate."),
            new Line(lucas, "Strongest signal in town."));

        _clock.Ago(TimeSpan.FromHours(4));
        var atlas = await PostAsync(isla, SparkKind.BookPlot,
            "Title: The Cartographer’s Daughter\n\nMira inherits her father’s unfinished atlas and finds a " +
            "coastline no ship has ever charted. To finish his last map she must sail to it, and learn why " +
            "every sailor who went before came home with blank pages.",
            ct, aiPrompt: "a girl finishes her late father’s atlas");
        await LikeAsync(atlas, ct, lucas, omar, sofia, amara, kenji, theo);
        await TalkAsync(atlas, ct,
            new Line(nova, "“Came home with blank pages” is such a hook."),
            new Line(isla, "I only gave it the atlas. The blank pages surprised me too.", IsReply: true));

        await FollowAsync(ct);

        // Chats with Nova
        await ConversationAsync(nova, theo, ct,
            new Said(TimeSpan.FromDays(5), theo, "Found three lighthouses within an hour of the city. Want location photos?"),
            new Said(TimeSpan.FromDays(5) - TimeSpan.FromMinutes(20), nova, "Yes please! The one with the red door, if it exists."),
            new Said(TimeSpan.FromDays(4.9), theo, "It exists. I’ll shoot it at blue hour on Sunday."),
            new Said(TimeSpan.FromDays(4.8), nova, "You’re the best."));
        await ConversationAsync(nova, isla, ct,
            new Said(TimeSpan.FromDays(1.6), isla, "Would you ever turn The Last Signal into a novella?"),
            new Said(TimeSpan.FromDays(1.5), nova, "Only if you write the map at the front."),
            new Said(TimeSpan.FromHours(5), isla, "Deal. I already sketched the coastline."));
        await ConversationAsync(nova, sofia, ct,
            new Said(TimeSpan.FromDays(1), nova, "The table read is at 7. Bring your best lighthouse voice."),
            new Said(TimeSpan.FromHours(20), sofia, "Should the lighthouse have an accent?"),
            new Said(TimeSpan.FromHours(19), nova, "Absolutely not."),
            new Said(TimeSpan.FromHours(2.5), nova, "", Shares: tableRead),
            new Said(TimeSpan.FromHours(2), sofia, "It’s going to have an accent."),
            new Said(TimeSpan.FromHours(1), sofia, "Also, I’m bringing my cat. She has notes."));

        // When everyone was last around
        await LastSeenAsync(theo, TimeSpan.FromMinutes(4), ct);
        await LastSeenAsync(sofia, TimeSpan.FromMinutes(12), ct);
        await LastSeenAsync(kenji, TimeSpan.FromMinutes(40), ct);
        await LastSeenAsync(isla, TimeSpan.FromHours(1), ct);
        await LastSeenAsync(amara, TimeSpan.FromHours(3), ct);
        await LastSeenAsync(omar, TimeSpan.FromHours(5), ct);
        await LastSeenAsync(lucas, TimeSpan.FromDays(1), ct);

        logger.LogInformation("Seeded demo data: 8 members with posts, threads, likes, follows and chats");
        return true;
    }

    /// <param name="portrait">The name of their picture in <c>Seeding/Art</c>.</param>
    private async Task<Member> MemberAsync(
        string username, string displayName, string bio, string portrait, string passwordHash, CancellationToken ct)
    {
        var user = new UserEntity
        {
            Username = username,
            DisplayName = displayName,
            Email = username + EmailDomain,
            PasswordHash = passwordHash,
            Bio = bio,
            CreatedAt = _clock.GetUtcNow().UtcDateTime,
        };
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        user.AvatarKey = await StoreArtAsync(portrait, StorageKeys.Avatars, user.Id, ct);
        await db.SaveChangesAsync(ct);
        return new Member(user.Id, username);
    }

    private async Task<long> PostAsync(
        Member author, SparkKind kind, string body, CancellationToken ct, string? aiPrompt = null, string? picture = null)
    {
        var imageKey = picture is null ? null : await StoreArtAsync(picture, StorageKeys.Images, author.Id, ct);
        var post = await Posts.CreateAsync(
            author.Id,
            new CreatePostRequest { Kind = kind, Body = body, AiPrompt = aiPrompt, ImageKey = imageKey },
            ct);
        _clock.Later(TimeSpan.FromMinutes(5));
        return post.Id;
    }

    private async Task TalkAsync(long postId, CancellationToken ct, params Line[] lines)
    {
        long answered = 0;
        foreach (var (from, body, isReply) in lines)
        {
            _clock.Later(TimeSpan.FromMinutes(12));
            var request = new CommentRequest { Body = body };
            var said = isReply
                ? await Comments.ReplyAsync(answered, from.Id, request, ct)
                : await Comments.CommentOnPostAsync(postId, from.Id, request, ct);
            answered = said.Id;
        }
    }

    private async Task LikeAsync(long postId, CancellationToken ct, params Member[] fans)
    {
        foreach (var fan in fans)
        {
            await Posts.LikeAsync(postId, fan.Id, ct);
            _clock.Later(TimeSpan.FromMinutes(2));
        }
    }

    /// <summary>
    /// Everyone in <see cref="FollowGraph"/> follows, each at their time.
    /// Following is idempotent, so follows already there are left as they are.
    /// </summary>
    private async Task FollowAsync(CancellationToken ct)
    {
        var usernames = FollowGraph.Select(follow => follow.Follower).Distinct().ToList();
        var ids = await db.Users
            .Where(user => usernames.Contains(user.Username))
            .ToDictionaryAsync(user => user.Username, user => user.Id, StringComparer.OrdinalIgnoreCase, ct);
        foreach (var (follower, followee, ago) in FollowGraph)
        {
            _clock.Ago(ago);
            await Follows.FollowAsync(ids[follower], followee, ct);
        }
    }

    private async Task LastSeenAsync(Member member, TimeSpan ago, CancellationToken ct)
    {
        DateTime? seenAt = (realTime.GetUtcNow() - ago).UtcDateTime;
        await db.Users
            .Where(user => user.Id == member.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(user => user.LastSeenAt, seenAt), ct);
    }

    private async Task MarkActivityReadAsync(Member member, CancellationToken ct)
    {
        DateTime? readAt = _clock.GetUtcNow().UtcDateTime;
        await db.Users
            .Where(user => user.Id == member.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(user => user.ActivityReadAt, readAt), ct);
    }

    /// <summary>
    /// A conversation between the main member and someone else. Whoever
    /// sends a message has read everything before it, so what's left unread
    /// is what came after each one's last reply.
    /// </summary>
    private async Task ConversationAsync(Member main, Member other, CancellationToken ct, params Said[] messages)
    {
        _clock.Ago(messages[0].Ago);
        var (conversation, _) = await Chat.OpenAsync(main.Id, other.Username, ct);
        long? lastMessageId = null;
        foreach (var (ago, from, body, shares) in messages)
        {
            _clock.Ago(ago);
            if (lastMessageId is { } previous)
            {
                await Chat.MarkReadAsync(conversation.Id, from.Id, previous, ct);
            }

            var sent = await Chat.SendAsync(
                conversation.Id, from.Id, new SendMessageRequest { Body = body, SharedPostId = shares }, ct);
            lastMessageId = sent.Id;
        }
    }

    /// <summary>
    /// Stores one of the pictures shipped in <c>Seeding/Art</c>, so the demo
    /// looks the same whichever AI is set, or none.
    /// </summary>
    private async Task<string> StoreArtAsync(string name, string folder, long ownerId, CancellationToken ct)
    {
        await using var picture = typeof(DemoSeeder).Assembly.GetManifestResourceStream($"{name}.jpg")
            ?? throw new InvalidOperationException($"No picture named {name} in Seeding/Art.");
        return await images.SaveAsync(picture, folder, ownerId, ct);
    }

    private sealed record Member(long Id, string Username);

    /// <summary>One comment under a seeded spark: on the spark, or answering the line before it.</summary>
    private sealed record Line(Member From, string Body, bool IsReply = false);

    /// <summary>One member following another, this long before the real now.</summary>
    private sealed record Followed(string Follower, string Followee, TimeSpan Ago);

    /// <summary>One message in a seeded chat, optionally sharing a spark.</summary>
    private sealed record Said(TimeSpan Ago, Member From, string Body, long? Shares = null);

    /// <summary>A clock the seeder moves, so seeded content spreads over past weeks.</summary>
    private sealed class SeedClock(DateTimeOffset realNow) : TimeProvider
    {
        private readonly DateTimeOffset _realNow = realNow;
        private DateTimeOffset _current = realNow;

        public override DateTimeOffset GetUtcNow() => _current;

        /// <summary>Sets the clock to a time before the real now.</summary>
        public void Ago(TimeSpan ago) => _current = _realNow - ago;

        public void Later(TimeSpan step) => _current += step;
    }
}
