namespace Sparks.Api.Common.Security;

/// <summary>The policy can be strict because the API only serves JSON and images.</summary>
public sealed class SecurityHeadersMiddleware(RequestDelegate next)
{
    private static readonly KeyValuePair<string, string>[] Headers =
    [
        new("X-Content-Type-Options", "nosniff"),
        new("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"),
        new("X-Frame-Options", "DENY"),
        // API addresses can contain ids. Never send them to other sites.
        new("Referrer-Policy", "no-referrer"),
        // Answers depend on who asks. Pictures don't, and set their own.
        new("Cache-Control", "no-store"),
    ];

    public Task InvokeAsync(HttpContext context)
    {
        context.Response.OnStarting(() =>
        {
            foreach (var (name, value) in Headers)
            {
                context.Response.Headers.TryAdd(name, value);
            }

            return Task.CompletedTask;
        });

        return next(context);
    }
}
