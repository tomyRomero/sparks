using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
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
/// Goes through the real services, with a clock the seeder moves so the content spreads over two weeks.
/// </summary>
public sealed class DemoSeeder(
    SparksDbContext db,
    IDbContextFactory<SparksDbContext> contexts,
    HybridCache cache,
    UploadRegister uploads,
    ImageUploadService images,
    IHubContext<RealtimeHub, IRealtimeClient> hub,
    TimeProvider realTime,
    ILogger<DemoSeeder> logger)
{
    /// <summary>The one with unread activity and messages.</summary>
    public const string MainUsername = "maria_reyes";

    public const string MainEmail = MainUsername + EmailDomain;

    /// <summary>Reserved for tests, and refused at sign-up.</summary>
    public const string EmailDomain = "@sparks.test";

    private static readonly TimeSpan JoinedAgo = TimeSpan.FromDays(30);

    private readonly SeedClock _clock = new(realTime.GetUtcNow());
    private DemoAccount Closed => new(db, Options.Create(new DemoOptions()));
    private ActivityNotifier Activity => new(db, hub, NullLogger<ActivityNotifier>.Instance);
    private PostNotifier Watchers => new(db, hub, realTime, NullLogger<PostNotifier>.Instance);
    private PostService Posts => new(db, contexts, cache, _clock, uploads, Closed, Activity, Watchers);
    private CommentService Comments => new(db, _clock, Closed, Activity, Watchers);
    private ChatService Chat => new(db, _clock, Closed, hub);
    private FollowService Follows => new(db, _clock, Closed, Activity);

    /// <summary>
    /// Maria follows five of the seven, to make her Following feed differ from the full one. Three followed her
    /// recently, for her unread activity.
    /// </summary>
    private static readonly Followed[] FollowGraph =
    [
        new("maria_reyes", "daniel_park", TimeSpan.FromDays(29)),
        new("maria_reyes", "anna_novak", TimeSpan.FromDays(29) - TimeSpan.FromHours(2)),
        new("daniel_park", "maria_reyes", TimeSpan.FromDays(28.5)),
        new("daniel_park", "naoki_mori", TimeSpan.FromDays(28.4)),
        new("joy_okafor", "naoki_mori", TimeSpan.FromDays(28)),
        new("naoki_mori", "joy_okafor", TimeSpan.FromDays(27.9)),
        new("anna_novak", "maria_reyes", TimeSpan.FromDays(27.5)),
        new("anna_novak", "naoki_mori", TimeSpan.FromDays(27.4)),
        new("lucas_meyer", "omar_haddad", TimeSpan.FromDays(27)),
        new("omar_haddad", "lucas_meyer", TimeSpan.FromDays(26.9)),
        new("maria_reyes", "sofia_ruiz", TimeSpan.FromDays(26.5)),
        new("sofia_ruiz", "maria_reyes", TimeSpan.FromDays(26.4)),
        new("joy_okafor", "daniel_park", TimeSpan.FromDays(26)),
        new("naoki_mori", "daniel_park", TimeSpan.FromDays(25.5)),
        new("maria_reyes", "naoki_mori", TimeSpan.FromDays(25)),
        new("lucas_meyer", "maria_reyes", TimeSpan.FromDays(24.5)),
        new("sofia_ruiz", "lucas_meyer", TimeSpan.FromDays(24)),
        new("anna_novak", "joy_okafor", TimeSpan.FromDays(23)),
        new("naoki_mori", "anna_novak", TimeSpan.FromDays(22)),
        new("joy_okafor", "anna_novak", TimeSpan.FromDays(21)),
        new("omar_haddad", "anna_novak", TimeSpan.FromDays(20)),
        new("lucas_meyer", "sofia_ruiz", TimeSpan.FromDays(18)),
        new("daniel_park", "joy_okafor", TimeSpan.FromDays(16)),
        new("maria_reyes", "lucas_meyer", TimeSpan.FromDays(10)),
        new("joy_okafor", "maria_reyes", TimeSpan.FromDays(1.5)),
        new("naoki_mori", "maria_reyes", TimeSpan.FromHours(4.5)),
        new("omar_haddad", "maria_reyes", TimeSpan.FromHours(4)),
    ];

    /// <summary>Everything seeded is from then or before.</summary>
    public static DateTime SeededAt(UserEntity main) => main.CreatedAt + JoinedAgo;

    /// <summary>False when the demo members are already there.</summary>
    public async Task<bool> RunAsync(string password, CancellationToken ct)
    {
        if (await db.Users.AnyAsync(user => user.Email.EndsWith(EmailDomain), ct))
        {
            logger.LogInformation("The demo data is already in this database");
            return false;
        }

        var passwordHash = Passwords.Hash(password);
        await db.InTransactionAsync(() => FillAsync(passwordHash, ct), ct);
        logger.LogInformation("Seeded demo data: 8 members with posts, threads, likes, follows and chats");
        return true;
    }

    private async Task FillAsync(string passwordHash, CancellationToken ct)
    {
        // Members, a month ago
        _clock.Ago(JoinedAgo);
        var maria = await MemberAsync(MainUsername, "Maria Reyes",
            "Screenwriter by night, barista by day. Collecting plot twists.", passwordHash, ct);
        var daniel = await MemberAsync("daniel_park", "Daniel Park",
            "Landscape photographer. Chasing blue hour in every city.", passwordHash, ct);
        var joy = await MemberAsync("joy_okafor", "Joy Okafor",
            "Designer. Slow fashion and far too many sketchbooks.", passwordHash, ct);
        var lucas = await MemberAsync("lucas_meyer", "Lucas Meyer",
            "Backend developer who writes haiku while the build runs.", passwordHash, ct);
        var anna = await MemberAsync("anna_novak", "Anna Novak",
            "Reader of old maps, writer of new stories.", passwordHash, ct);
        var naoki = await MemberAsync("naoki_mori", "Naoki Mori",
            "Painter. Oil, ink and the occasional coffee stain.", passwordHash, ct);
        var sofia = await MemberAsync("sofia_ruiz", "Sofia Ruiz",
            "Stand-up on weekends. Every joke is tested on my cat first.", passwordHash, ct);
        var omar = await MemberAsync("omar_haddad", "Omar Haddad",
            "Philosophy graduate, professional overthinker.", passwordHash, ct);

        // Two weeks of posts, each with its likes and talk
        _clock.Ago(TimeSpan.FromDays(13));
        var buttons = await PostAsync(joy, SparkKind.Regular,
            "Swapped every plastic button in the new collection for coconut shell. Small change, big difference.", ct);
        await LikeAsync(buttons, ct, naoki, anna);
        await TalkAsync(buttons, ct, new Line(anna, "I would buy a coat just for the buttons."));

        _clock.Ago(TimeSpan.FromDays(12));
        var question = await PostAsync(omar, SparkKind.Quote,
            "A question asked honestly is already half an answer.", ct, aiPrompt: "honest questions");
        await LikeAsync(question, ct, joy, lucas);
        await TalkAsync(question, ct, new Line(joy, "Is it?"));

        _clock.Ago(TimeSpan.FromDays(11));
        var codeReview = await PostAsync(lucas, SparkKind.Regular,
            "Hot take: the best code review comment is a question, not an instruction.", ct);
        await LikeAsync(codeReview, ct, sofia, daniel, omar);
        await TalkAsync(codeReview, ct, new Line(omar, "Philosophy has been reviewing that way for centuries."));

        _clock.Ago(TimeSpan.FromDays(10));
        var catReview = await PostAsync(sofia, SparkKind.Joke,
            "My cat reviewed my new set.\n\nTwo stars: “Not enough tuna references.”", ct);
        await LikeAsync(catReview, ct, anna, daniel, joy);
        await TalkAsync(catReview, ct, new Line(naoki, "The cat makes a fair point."));

        _clock.Ago(TimeSpan.FromDays(9));
        var buildHaiku = await PostAsync(lucas, SparkKind.Haiku,
            "Green tests at midnight\nthe coffee has gone cold, but\nthe build is still warm", ct);
        await LikeAsync(buildHaiku, ct, anna, daniel, omar);
        await TalkAsync(buildHaiku, ct, new Line(sofia, "The most romantic thing a developer has ever said."));

        _clock.Ago(TimeSpan.FromDays(8));
        var autumnRail = await PostAsync(joy, SparkKind.Fashion,
            "Title: An autumn rail\n\nThe colours of wet sand: cream knits, camel wool and soft brown ribbing. " +
            "Nothing on it shouts.",
            ct, picture: new("autumn-rail", "Cream, camel and brown knitwear on a rail in a lit shop window."));
        await LikeAsync(autumnRail, ct, sofia, anna, naoki);
        await TalkAsync(autumnRail, ct, new Line(naoki, "My whole palette, on hangers."));

        _clock.Ago(TimeSpan.FromDays(7));
        var seventhTime = await PostAsync(maria, SparkKind.Haiku,
            "Script pages scattered\nthe lighthouse scene rewritten\nfor the seventh time",
            ct, aiPrompt: "rewriting the same scene again");
        await LikeAsync(seventhTime, ct, anna, sofia, lucas);
        await TalkAsync(seventhTime, ct, new Line(lucas, "Seventh time is the charm. Mine is usually the fourteenth build."));

        _clock.Ago(TimeSpan.FromDays(6.5));
        var geese = await PostAsync(anna, SparkKind.Regular,
            "Found a 1910 map of my city at a flea market. Half the streets have different names and one is " +
            "just labelled “here be geese”.", ct);
        await LikeAsync(geese, ct, omar, naoki, maria);
        await TalkAsync(geese, ct, new Line(daniel, "I would move to the geese district."));

        _clock.Ago(TimeSpan.FromDays(6));
        var stillLit = await PostAsync(daniel, SparkKind.Photography,
            "Title: No power, still lit\n\nA dead bulb held up to the last of the sunset. 50mm, wide open.",
            ct, picture: new("still-lit", "A hand in a blue sleeve holds a clear bulb up against a pink sky."));
        await LikeAsync(stillLit, ct, naoki, anna, joy, sofia);
        await TalkAsync(stillLit, ct, new Line(sofia, "I have never felt so seen by a light bulb."));

        _clock.Ago(TimeSpan.FromDays(5.5));
        var studio = await PostAsync(naoki, SparkKind.Regular,
            "Opening my studio this Saturday for the first time. Tea, paint-stained tables, and every canvas " +
            "that didn’t make it into the show.",
            ct, picture: new("studio", "Three brushes loaded with red and yellow, drying on a half-painted canvas."));
        await LikeAsync(studio, ct, sofia, anna, joy, daniel);
        await TalkAsync(studio, ct, new Line(maria, "I’ll bring pastries."));

        _clock.Ago(TimeSpan.FromDays(5));
        var tableRead = await PostAsync(maria, SparkKind.Regular,
            "Table read next Friday! Thank you to everyone who volunteered to be the lighthouse.", ct);
        await LikeAsync(tableRead, ct, naoki, lucas, daniel, sofia);
        await TalkAsync(tableRead, ct,
            new Line(sofia, "The lighthouse has been rehearsing. The lighthouse is ready."),
            new Line(maria, "Please tell the lighthouse it only has one line.", IsReply: true));

        _clock.Ago(TimeSpan.FromDays(4.5));
        var decide = await PostAsync(omar, SparkKind.Aphorism, "We don’t find time. We decide what it’s for.", ct);
        await LikeAsync(decide, ct, sofia, daniel, anna, lucas);
        await TalkAsync(decide, ct,
            new Line(daniel, "Printing this above my desk."),
            new Line(omar, "Print it big. It likes being big.", IsReply: true));

        _clock.Ago(TimeSpan.FromDays(4));
        var mountainLake = await PostAsync(daniel, SparkKind.Photography,
            "Title: Noon on a mountain lake\n\nThe water so clear the rowing boat seems to hang above its own " +
            "shadow. 24mm, one frame.",
            ct, picture: new("mountain-lake", "A small wooden rowing boat on a turquoise lake, with steep mountains all around."));
        await LikeAsync(mountainLake, ct, anna, naoki, omar, joy, sofia);
        await TalkAsync(mountainLake, ct,
            new Line(maria, "This looks like the opening shot of a film."),
            new Line(daniel, "Then it’s yours. Credit me in the titles.", IsReply: true));

        _clock.Ago(TimeSpan.FromDays(3));
        var tideClock = await PostAsync(naoki, SparkKind.Artwork,
            "Title: Tide Clock\n\nOil on linen. A kitchen clock half-sunk in the sea at dawn, a branch of driftwood " +
            "over its shoulder and two gulls on top. The quiet feeling of time that has stopped rushing.",
            ct, aiPrompt: "time slowing down by the sea",
            picture: new("tide-clock", "A round clock half under grey waves at dawn, with two gulls standing on it."));
        await LikeAsync(tideClock, ct, sofia, anna, daniel, joy, maria);
        await TalkAsync(tideClock, ct,
            new Line(joy, "The gulls look like they own it."),
            new Line(naoki, "They do. I only borrowed the clock.", IsReply: true));

        // Maria last opened her activity here. Everything after is unread.
        await MarkActivityReadAsync(maria, ct);

        _clock.Ago(TimeSpan.FromDays(2));
        var lastSignal = await PostAsync(maria, SparkKind.MovieScript,
            "Title: The Last Signal\n\nWhen a lighthouse keeper picks up a radio station that went off air in 1962, " +
            "she and a sceptical engineer race an oncoming storm to find who is still broadcasting, and why every " +
            "song is addressed to her. As the night closes in, the signal starts answering back.",
            ct, aiPrompt: "a lighthouse keeper hears a radio station that went off air decades ago",
            picture: new("last-signal", "A lighthouse in green storm clouds, and an old radio glowing on the rocks below."));
        await LikeAsync(lastSignal, ct, sofia, joy, naoki, anna, daniel);
        await TalkAsync(lastSignal, ct,
            new Line(daniel, "The radio answering back gave me chills. Is this the short film?"),
            new Line(maria, "It is! Shooting in spring if the weather cooperates.", IsReply: true),
            new Line(anna, "Save me a seat in spring. I would read it as a novel too."));

        _clock.Ago(TimeSpan.FromDays(1));
        var barista = await PostAsync(sofia, SparkKind.Joke,
            "I asked the barista for something strong.\n\nShe handed me the Wi-Fi password.",
            ct, aiPrompt: "coffee shops");
        await LikeAsync(barista, ct, anna, omar, joy, lucas, naoki);
        await TalkAsync(barista, ct,
            new Line(maria, "As a barista: this is accurate."),
            new Line(lucas, "Strongest signal in town."));

        _clock.Ago(TimeSpan.FromHours(4));
        var atlas = await PostAsync(anna, SparkKind.BookPlot,
            "Title: Where the Atlas Stops\n\nMira inherits her father’s unfinished maps and finds a " +
            "coastline no ship has ever charted. To finish his last map she must sail to it, and learn why " +
            "every sailor who went before came home with blank pages.",
            ct, aiPrompt: "a girl finishes her late father’s atlas");
        await LikeAsync(atlas, ct, lucas, omar, sofia, joy, naoki, daniel);
        await TalkAsync(atlas, ct,
            new Line(maria, "“Came home with blank pages” is such a hook."),
            new Line(anna, "I only gave it the atlas. The blank pages surprised me too.", IsReply: true));

        await FollowAsync(ct);

        // Chats with Maria
        await ConversationAsync(maria, daniel, ct,
            new Said(TimeSpan.FromDays(5), daniel, "Found three lighthouses within an hour of the city. Want location photos?"),
            new Said(TimeSpan.FromDays(5) - TimeSpan.FromMinutes(20), maria, "Yes please! The one with the red door, if it exists."),
            new Said(TimeSpan.FromDays(4.9), daniel, "It exists. I’ll shoot it at blue hour on Sunday."),
            new Said(TimeSpan.FromDays(4.8), maria, "You’re the best."));
        await ConversationAsync(maria, anna, ct,
            new Said(TimeSpan.FromDays(1.6), anna, "Would you ever turn The Last Signal into a novella?"),
            new Said(TimeSpan.FromDays(1.5), maria, "Only if you write the map at the front."),
            new Said(TimeSpan.FromHours(5), anna, "Deal. I already sketched the coastline."));
        await ConversationAsync(maria, sofia, ct,
            new Said(TimeSpan.FromDays(1), maria, "The table read is at 7. Bring your best lighthouse voice."),
            new Said(TimeSpan.FromHours(20), sofia, "Should the lighthouse have an accent?"),
            new Said(TimeSpan.FromHours(19), maria, "Absolutely not."),
            new Said(TimeSpan.FromHours(2.5), maria, "", Shares: tableRead),
            new Said(TimeSpan.FromHours(2), sofia, "It’s going to have an accent."),
            new Said(TimeSpan.FromHours(1), sofia, "Also, I’m bringing my cat. She has notes."));

        // When everyone was last around
        await LastSeenAsync(daniel, TimeSpan.FromMinutes(4), ct);
        await LastSeenAsync(sofia, TimeSpan.FromMinutes(12), ct);
        await LastSeenAsync(naoki, TimeSpan.FromMinutes(40), ct);
        await LastSeenAsync(anna, TimeSpan.FromHours(1), ct);
        await LastSeenAsync(joy, TimeSpan.FromHours(3), ct);
        await LastSeenAsync(omar, TimeSpan.FromHours(5), ct);
        await LastSeenAsync(lucas, TimeSpan.FromDays(1), ct);
    }

    private async Task<Member> MemberAsync(
        string username, string displayName, string bio, string passwordHash, CancellationToken ct)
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
        return new Member(user.Id, username);
    }

    private async Task<long> PostAsync(
        Member author, SparkKind kind, string body, CancellationToken ct, string? aiPrompt = null, Art? picture = null)
    {
        var imageKey = picture is null ? null : await StoreArtAsync(picture.Name, author.Id, ct);
        var post = await Posts.CreateAsync(
            author.Id,
            new CreatePostRequest
            {
                Kind = kind,
                Body = body,
                AiPrompt = aiPrompt,
                ImageKey = imageKey,
                ImageDescription = picture?.Shows,
            },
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
    /// Whoever sends a message has read everything before it. What's left unread came after each one's last reply.
    /// </summary>
    private async Task ConversationAsync(Member main, Member other, CancellationToken ct, params Said[] messages)
    {
        _clock.Ago(messages[0].Ago);
        var (conversationId, _) = await Chat.OpenAsync(main.Id, other.Username, ct);
        long? lastMessageId = null;
        foreach (var (ago, from, body, shares) in messages)
        {
            _clock.Ago(ago);
            if (lastMessageId is { } previous)
            {
                await Chat.MarkReadAsync(conversationId, from.Id, previous, ct);
            }

            var sent = await Chat.SendAsync(
                conversationId, from.Id, new SendMessageRequest { Body = body, SharedPostId = shares }, ct);
            lastMessageId = sent.Id;
        }
    }

    /// <summary>Shipped with the app. The demo looks the same with any AI, or none.</summary>
    private async Task<string> StoreArtAsync(string name, long ownerId, CancellationToken ct)
    {
        await using var picture = typeof(DemoSeeder).Assembly.GetManifestResourceStream($"{name}.jpg")
            ?? throw new InvalidOperationException($"No picture named {name} in Seeding/Art.");
        return await images.SaveAsync(picture, ImageUse.Post, ownerId, ct);
    }

    private sealed record Member(long Id, string Username);

    private sealed record Art(string Name, string Shows);

    private sealed record Line(Member From, string Body, bool IsReply = false);

    private sealed record Followed(string Follower, string Followee, TimeSpan Ago);

    private sealed record Said(TimeSpan Ago, Member From, string Body, long? Shares = null);

    private sealed class SeedClock(DateTimeOffset realNow) : TimeProvider
    {
        private readonly DateTimeOffset _realNow = realNow;
        private DateTimeOffset _current = realNow;

        public override DateTimeOffset GetUtcNow() => _current;

        public void Ago(TimeSpan ago) => _current = _realNow - ago;

        public void Later(TimeSpan step) => _current += step;
    }
}
