using System.Net;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Storage;
using Sparks.Api.Storage.Models;
using Sparks.Api.Storage.Services;
using Sparks.Tests.Infrastructure;

namespace Sparks.Tests.Storage;

public sealed class UploadSweepTests(SparksApiFactory factory) : IDisposable
{
    /// <summary>A folder of its own. The sweep mustn't touch other tests' uploads.</summary>
    private readonly string _root = Path.Combine(Path.GetTempPath(), $"sparks-sweep-{Guid.NewGuid():N}");

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_day_later_unused_uploads_are_deleted_and_used_ones_stay()
    {
        var clock = new FakeTimeProvider(DateTimeOffset.UtcNow);
        await using var api = WithFolder(factory, clock);
        var (member, _) = await api.SignedInClientAsync(Ct);
        var unused = await UploadAsync(member);
        var attached = await UploadAsync(member);
        (await member.PostJsonAsync(
            "/api/v1/posts",
            new CreatePostRequest { Kind = SparkKind.Photography, Body = "Kept", ImageKey = attached.Key },
            Ct)).EnsureSuccessStatusCode();
        clock.Advance(TimeSpan.FromHours(25));
        var recent = await UploadAsync((await api.SignedInClientAsync(Ct)).Client);

        await SweepAsync(api);

        (await StatusAsync(api, unused.Url)).Should().Be(HttpStatusCode.NotFound);
        (await StatusAsync(api, attached.Url)).Should().Be(HttpStatusCode.OK);
        (await StatusAsync(api, recent.Url)).Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Images_this_database_has_never_heard_of_are_left_alone()
    {
        await using var api = WithFolder(factory, TimeProvider.System);
        var (member, _) = await api.SignedInClientAsync(Ct);
        var attached = await member.CreatePictureAsync("On a spark", SparkKind.Photography, Ct);
        var waiting = await UploadAsync(member);

        var monthsLater = new FakeTimeProvider(DateTimeOffset.UtcNow.AddDays(90));
        await using var stranger = WithFolder(await factory.WithDatabaseAsync("SparksEmpty", Ct), monthsLater);
        await SweepAsync(stranger);

        (await StatusAsync(api, attached.ImageUrl!)).Should().Be(HttpStatusCode.OK);
        (await StatusAsync(api, waiting.Url)).Should().Be(HttpStatusCode.OK);
    }

    public void Dispose()
    {
        if (Directory.Exists(_root))
        {
            Directory.Delete(_root, recursive: true);
        }
    }

    private WebApplicationFactory<Program> WithFolder(WebApplicationFactory<Program> api, TimeProvider clock) =>
        api.WithWebHostBuilder(builder => builder
            .UseSetting($"{StorageOptions.SectionName}:{nameof(StorageOptions.LocalRoot)}", _root)
            .ConfigureTestServices(services => services.AddSingleton(clock)));

    private static async Task SweepAsync(WebApplicationFactory<Program> api)
    {
        await using var scope = api.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<UploadRegister>().SweepAsync(Ct);
    }

    private static async Task<HttpStatusCode> StatusAsync(WebApplicationFactory<Program> api, string url) =>
        (await api.CreateClient().GetAsync(url, Ct)).StatusCode;

    private static async Task<UploadedImage> UploadAsync(HttpClient client)
    {
        var response = await client.PostAsync("/api/v1/images", ContentHelpers.PngForm(), Ct);
        response.EnsureSuccessStatusCode();
        return await response.ReadAsync<UploadedImage>(Ct);
    }
}
