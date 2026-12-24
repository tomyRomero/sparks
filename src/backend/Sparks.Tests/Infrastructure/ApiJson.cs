using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.Testing;
using Sparks.Api.Auth.Models;
using Sparks.Api.Auth.Services;

namespace Sparks.Tests.Infrastructure;

internal static class ApiJson
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false) },
    };

    public static Task<HttpResponseMessage> PostJsonAsync<T>(this HttpClient client, string url, T body, CancellationToken ct) =>
        client.PostAsJsonAsync(url, body, Options, ct);

    public static Task<HttpResponseMessage> PatchJsonAsync<T>(this HttpClient client, string url, T body, CancellationToken ct) =>
        client.PatchAsJsonAsync(url, body, Options, ct);

    public static async Task<T> ReadAsync<T>(this HttpResponseMessage response, CancellationToken ct) =>
        await response.Content.ReadFromJsonAsync<T>(Options, ct)
            ?? throw new InvalidOperationException("The response had no body.");

    public static async Task<T> GetJsonAsync<T>(this HttpClient client, string url, CancellationToken ct) =>
        await client.GetFromJsonAsync<T>(url, Options, ct)
            ?? throw new InvalidOperationException("The response had no body.");

    public static async Task<string?> ProblemCodeAsync(this HttpResponseMessage response, CancellationToken ct) =>
        (await response.ReadAsync<JsonElement>(ct)).GetProperty("code").GetString();

    public static async Task<(HttpClient Client, CurrentUserResponse User)> SignedInClientAsync(
        this WebApplicationFactory<Program> api, CancellationToken ct)
    {
        var (client, user, _) = await api.SignedInWithTokenAsync(ct);
        return (client, user);
    }

    /// <summary>The token is for connections that can't carry the cookie, such as the hub's in tests.</summary>
    public static async Task<(HttpClient Client, CurrentUserResponse User, string AccessToken)> SignedInWithTokenAsync(
        this WebApplicationFactory<Program> api, CancellationToken ct)
    {
        var client = api.CreateClient();
        var response = await client.SignUpAsync(AuthHelpers.NewAccount(), ct);
        response.EnsureSuccessStatusCode();
        return (client, await response.ReadAsync<CurrentUserResponse>(ct), response.CookieValue(AuthCookies.AccessToken));
    }
}
