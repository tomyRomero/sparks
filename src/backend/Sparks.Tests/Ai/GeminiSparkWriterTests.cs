using System.Net;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Sparks.Api.Ai;
using Sparks.Api.Ai.Providers;
using Sparks.Api.Ai.Services;
using Sparks.Api.Common.Errors;
using Sparks.Api.Posts.Data;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Ai;

public sealed class GeminiSparkWriterTests
{
    private readonly string _apiKey = $"key-{Guid.NewGuid():N}";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task It_sends_the_kinds_brief_and_asks_for_json_with_the_key_in_a_header()
    {
        var handler = new StubHttpHandler(
            HttpStatusCode.OK, Reply("""{"body":"Title: Tide","imagePrompt":"A lighthouse at night."}"""));

        await Writer(handler).DraftAsync(SparkKind.MovieScript, "A keeper hears a ghost", Ct).LastAsync(Ct);

        handler.Request!.RequestUri!.ToString().Should().Be(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:streamGenerateContent?alt=sse",
            "the key goes in a header, never the URL, so it can't end up in logs");
        handler.Request.Headers.GetValues("x-goog-api-key").Should().Equal(_apiKey);

        var body = JsonDocument.Parse(handler.RequestBody!).RootElement;
        body.GetProperty("contents")[0].GetProperty("parts")[0].GetProperty("text").GetString().Should().Be("A keeper hears a ghost");
        body.GetProperty("systemInstruction").GetProperty("parts")[0].GetProperty("text").GetString()
            .Should().Contain("movie synopsis").And.Contain("imagePrompt");
        var config = body.GetProperty("generationConfig");
        config.GetProperty("responseMimeType").GetString().Should().Be("application/json");
        config.GetProperty("responseSchema").GetProperty("required").EnumerateArray().Select(field => field.GetString())
            .Should().Equal("body", "imagePrompt");
    }

    [Fact]
    public async Task Each_piece_adds_what_can_be_read_so_far()
    {
        // As Gemini cuts them: in the middle of a word, of an escape and of a name.
        var reply = Reply(
            """{"body": "Title: Ti""", """de\""", """n\nShe said \"come""", """ back\".", "ima""", """gePrompt": "A light""", """house."}""");

        var pieces = await Writer(new StubHttpHandler(HttpStatusCode.OK, reply))
            .DraftAsync(SparkKind.MovieScript, "the tide", Ct).ToListAsync(Ct);

        pieces.Select(piece => piece.Body).Distinct().Should().Equal(
            "Title: Ti", "Title: Tide\n\nShe said \"come", "Title: Tide\n\nShe said \"come back\".");
        pieces[^1].ImagePrompt.Should().Be("A lighthouse.");
        pieces.Where(piece => piece.Finished).Should().Equal(pieces[^1]);
    }

    [Fact]
    public async Task Text_only_kinds_get_no_image_prompt()
    {
        var handler = new StubHttpHandler(HttpStatusCode.OK, Reply("""{"body":"Rain on the window","imagePrompt":"unasked"}"""));

        var draft = await Writer(handler).DraftAsync(SparkKind.Haiku, "rain", Ct).LastAsync(Ct);

        draft.ImagePrompt.Should().BeNull();
        JsonDocument.Parse(handler.RequestBody!).RootElement
            .GetProperty("generationConfig").GetProperty("responseSchema").GetProperty("required")
            .EnumerateArray().Select(field => field.GetString()).Should().Equal("body");
    }

    [Theory]
    [InlineData("")]
    [InlineData("data: not json\n\n")]
    [InlineData("""data: {"candidates":[{"finishReason":"MAX_TOKENS"}]}""" + "\n\n")]
    [InlineData("""data: {"candidates":[{"finishReason":"SAFETY"}]}""" + "\n\n")]
    public async Task A_draft_that_breaks_off_after_its_first_words_ends_unfinished(string rest)
    {
        var reply = """data: {"candidates":[{"content":{"parts":[{"text":"{\"body\":\"Half a quo"}]}}]}""" + "\n\n" + rest;

        var pieces = await Writer(new StubHttpHandler(HttpStatusCode.OK, reply))
            .DraftAsync(SparkKind.Quote, "something", Ct).ToListAsync(Ct);

        pieces.Should().Equal(new SparkDraft("Half a quo", ImagePrompt: null));
    }

    [Theory]
    [InlineData("""data: {"promptFeedback":{"blockReason":"SAFETY"}}""")]
    [InlineData("""data: {"candidates":[{"finishReason":"SAFETY"}]}""")]
    public async Task A_prompt_the_safety_filters_block_is_declined(string reply)
    {
        var draft = () => Writer(new StubHttpHandler(HttpStatusCode.OK, $"{reply}\n\n"))
            .DraftAsync(SparkKind.Joke, "something", Ct).LastAsync(Ct).AsTask();

        var error = (await draft.Should().ThrowAsync<ApiException>()).Which;
        error.StatusCode.Should().Be(StatusCodes.Status422UnprocessableEntity);
        error.Code.Should().Be("PROMPT_DECLINED");
    }

    [Theory]
    [InlineData(HttpStatusCode.InternalServerError, "{}")]
    [InlineData(HttpStatusCode.OK, "data: not json\n\n")]
    [InlineData(HttpStatusCode.OK, "data: {\"candidates\":[]}\n\n")]
    [InlineData(HttpStatusCode.OK, "data: {\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"not the json asked for\"}]}}]}\n\n")]
    public async Task A_failed_or_unreadable_answer_means_the_ai_is_unavailable(HttpStatusCode status, string reply)
    {
        var draft = () => Writer(new StubHttpHandler(status, reply))
            .DraftAsync(SparkKind.Quote, "something", Ct).LastAsync(Ct).AsTask();

        var error = (await draft.Should().ThrowAsync<ApiException>()).Which;
        error.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
        error.Code.Should().Be("AI_UNAVAILABLE");
    }

    private GeminiSparkWriter Writer(StubHttpHandler handler) => new(
        handler.Client(GeminiSparkWriter.BaseAddress),
        Options.Create(new GeminiOptions { ApiKey = _apiKey, Model = "gemini-test" }),
        NullLogger<GeminiSparkWriter>.Instance);

    /// <summary>Gemini's stream, with one event for each part of the JSON.</summary>
    private static string Reply(params string[] parts) => string.Concat(parts.Select((part, index) => $"data: {JsonSerializer.Serialize(new
    {
        candidates = new[]
        {
            new { content = new { parts = new[] { new { text = part } } }, finishReason = index == parts.Length - 1 ? "STOP" : null },
        },
    })}\n\n"));
}
