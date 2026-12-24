using System.Net;
using System.Net.Http.Json;
using System.Net.ServerSentEvents;
using System.Runtime.CompilerServices;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Sparks.Api.Ai;
using Sparks.Api.Ai.Models;
using Sparks.Api.Ai.Services;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Storage.Models;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Ai;

public sealed class AiTests(SparksApiFactory factory)
{
    private const string DraftsPath = "/api/v1/ai/drafts";
    private const string ImagesPath = "/api/v1/ai/images";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(SparkKind.Fashion, true)]
    [InlineData(SparkKind.Haiku, false)]
    public async Task A_draft_comes_in_pieces_and_a_visual_one_gets_an_image_prompt(SparkKind kind, bool hasImage)
    {
        var (member, _) = await factory.SignedInClientAsync(Ct);

        var response = await member.PostJsonAsync(DraftsPath, new DraftRequest { Kind = kind, Prompt = "the sea at night" }, Ct);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var pieces = await PiecesAsync(await response.Content.ReadAsStreamAsync(Ct)).ToListAsync(Ct);
        var draft = pieces[^1];
        draft.Finished.Should().BeTrue();
        pieces.SkipLast(1).Should().NotBeEmpty()
            .And.OnlyContain(piece => !piece.Finished && draft.Body.StartsWith(piece.Body, StringComparison.Ordinal));
        (draft.ImagePrompt is not null).Should().Be(hasImage);
    }

    [Fact]
    public async Task Cancelling_a_draft_stops_the_writer()
    {
        var writer = new StubWriter();
        using var api = factory.WithWebHostBuilder(builder =>
            builder.ConfigureTestServices(services => services.AddSingleton<ISparkWriter>(writer)));
        var (member, _) = await api.SignedInClientAsync(Ct);
        var request = new HttpRequestMessage(HttpMethod.Post, DraftsPath)
        {
            Content = JsonContent.Create(new DraftRequest { Kind = SparkKind.Joke, Prompt = "cats" }, options: ApiJson.Options),
        };
        var response = await member.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, Ct);
        await PiecesAsync(await response.Content.ReadAsStreamAsync(Ct)).FirstAsync(Ct);

        response.Dispose();

        await writer.Stopped.Task.WaitAsync(TimeSpan.FromSeconds(10), Ct);
    }

    [Fact]
    public async Task Regular_sparks_arent_drafted()
    {
        var (member, _) = await factory.SignedInClientAsync(Ct);

        var response = await member.PostJsonAsync(
            DraftsPath, new DraftRequest { Kind = SparkKind.Regular, Prompt = "anything" }, Ct);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ProblemCodeAsync(Ct)).Should().Be("NOT_AN_AI_KIND");
    }

    [Fact]
    public async Task A_blank_prompt_names_the_prompt_field()
    {
        var (member, _) = await factory.SignedInClientAsync(Ct);

        var response = await member.PostJsonAsync(DraftsPath, new DraftRequest { Kind = SparkKind.Haiku, Prompt = " " }, Ct);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadAsync<JsonElement>(Ct)).GetProperty("errors").EnumerateObject()
            .Select(error => error.Name).Should().Contain("prompt");
    }

    [Fact]
    public async Task A_painted_picture_is_stored_as_the_members_and_can_go_on_a_post()
    {
        var (member, user) = await factory.SignedInClientAsync(Ct);

        var painted = await member.PostJsonAsync(ImagesPath, new ImageRequest { Prompt = "A lighthouse at night" }, Ct);
        var image = await painted.ReadAsync<UploadedImage>(Ct);
        var post = await member.PostJsonAsync(
            "/api/v1/posts",
            new CreatePostRequest { Kind = SparkKind.Artwork, Body = "Tide Clock", AiPrompt = "a clock in the sea", ImageKey = image.Key },
            Ct);
        var file = await factory.CreateClient().GetAsync(image.Url, Ct);

        painted.StatusCode.Should().Be(HttpStatusCode.Created);
        image.Key.Should().StartWith($"images/{user.Id}/").And.EndWith(".png");
        post.StatusCode.Should().Be(HttpStatusCode.Created);
        (await post.ReadAsync<PostResponse>(Ct)).ImageUrl.Should().Be(image.Url);
        file.Content.Headers.ContentType!.MediaType.Should().Be("image/png");
    }

    [Theory]
    [InlineData(nameof(AiOptions.DailyPerMember), "AI_MEMBER_DAY_SPENT", HttpStatusCode.OK)]
    [InlineData(nameof(AiOptions.DailyForEveryone), "AI_DAY_SPENT", HttpStatusCode.TooManyRequests)]
    public async Task A_day_has_so_much_ai_for_a_member_and_for_everyone(string budget, string code, HttpStatusCode others)
    {
        using var api = factory.WithWebHostBuilder(builder => builder.UseSetting($"{AiOptions.SectionName}:{budget}", "1"));
        var (member, _) = await api.SignedInClientAsync(Ct);
        var (other, _) = await api.SignedInClientAsync(Ct);
        var joke = new DraftRequest { Kind = SparkKind.Joke, Prompt = "cats" };
        await member.PostJsonAsync(DraftsPath, joke, Ct);

        var refused = await member.PostJsonAsync(DraftsPath, joke, Ct);

        refused.StatusCode.Should().Be(HttpStatusCode.TooManyRequests);
        (await refused.ProblemCodeAsync(Ct)).Should().Be(code);
        (await other.PostJsonAsync(DraftsPath, joke, Ct)).StatusCode.Should().Be(others);
    }

    private static IAsyncEnumerable<SparkDraft> PiecesAsync(Stream answer) =>
        SseParser.Create(answer, (_, data) => JsonSerializer.Deserialize<SparkDraft>(data, ApiJson.Options)!)
            .EnumerateAsync(Ct)
            .Select(piece => piece.Data);

    /// <summary>Writes a few words, then goes on until it's stopped.</summary>
    private sealed class StubWriter : ISparkWriter
    {
        public TaskCompletionSource Stopped { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public async IAsyncEnumerable<SparkDraft> DraftAsync(
            SparkKind kind, string prompt, [EnumeratorCancellation] CancellationToken ct)
        {
            yield return new SparkDraft("Why did the cat", ImagePrompt: null);
            try
            {
                await Task.Delay(Timeout.Infinite, ct);
            }
            finally
            {
                Stopped.SetResult();
            }
        }
    }
}
