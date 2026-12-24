using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Net.Http.Headers;
using Sparks.Api.Auth.Models;
using Sparks.Api.Auth.Services;

namespace Sparks.Tests.Infrastructure;

internal static class AuthHelpers
{
    public static readonly string Password = $"pw-{Guid.NewGuid():N}";

    public static SignupRequest NewAccount()
    {
        var username = TestData.UniqueUsername();
        return new SignupRequest
        {
            Email = $"{username}@example.test",
            Username = username,
            DisplayName = "Test Person",
            Password = Password,
        };
    }

    public static Task<HttpResponseMessage> SignUpAsync(
        this HttpClient client, SignupRequest account, CancellationToken ct) =>
        client.PostAsJsonAsync("/api/v1/auth/signup", account, ct);

    public static Task<HttpResponseMessage> LogInAsync(
        this HttpClient client, string identifier, string password, CancellationToken ct) =>
        client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest { Identifier = identifier, Password = password }, ct);

    /// <summary>Keeps no cookies, for requests that must carry exactly the ones a test chooses.</summary>
    public static HttpClient CreateCookielessClient(this WebApplicationFactory<Program> factory) =>
        factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });

    public static Task<HttpResponseMessage> RefreshWithAsync(this HttpClient client, string refreshToken, CancellationToken ct)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        request.Headers.Add(HeaderNames.Cookie, $"{AuthCookies.RefreshToken}={refreshToken}");
        return client.SendAsync(request, ct);
    }

    public static SetCookieHeaderValue? SetCookie(this HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(HeaderNames.SetCookie, out var headers)
            ? SetCookieHeaderValue.ParseList(headers.ToList()).SingleOrDefault(cookie => cookie.Name == name)
            : null;

    public static string CookieValue(this HttpResponseMessage response, string name) =>
        response.SetCookie(name)?.Value.ToString()
            ?? throw new InvalidOperationException($"The response set no {name} cookie.");
}
