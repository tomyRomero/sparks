using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Options;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Errors;

namespace Sparks.Api.Common.Security;

public static class RateLimitPolicies
{
    public const string Login = "login";

    public const string Signup = "signup";

    /// <summary>Refreshing a session, signing out, and what the sign-in and sign-up forms look up.</summary>
    public const string Passive = "passive";

    public const string Posts = "posts";

    /// <summary>Comments, messages, likes and follows.</summary>
    public const string Writes = "writes";

    public const string Uploads = "uploads";
}

public sealed class RateLimitOptions
{
    public const string SectionName = "RateLimits";

    public int LoginPerMinute { get; set; } = 10;
    public int SignupPerMinute { get; set; } = 5;
    public int PassivePerMinute { get; set; } = 60;
    public int UploadsPerHour { get; set; } = 60;
}

public static class RateLimitingServiceCollectionExtensions
{
    // Roomy enough that nobody meets them by hand.
    private const int PostsPerHour = 30;
    private const int WritesPerMinute = 60;

    public static IServiceCollection AddSparksRateLimiting(
        this IServiceCollection services, IHostEnvironment environment)
    {
        // Roomier in development, for repeated testing by hand.
        services.AddOptions<RateLimitOptions>()
            .Configure(options =>
            {
                if (environment.IsDevelopment())
                {
                    options.LoginPerMinute = 50;
                    options.SignupPerMinute = 50;
                    options.PassivePerMinute = 200;
                }
            })
            .BindConfiguration(RateLimitOptions.SectionName);

        services.AddRateLimiter(options =>
        {
            options.OnRejected = (context, _) => throw ApiException.TooMany(
                "TOO_MANY_REQUESTS",
                "That’s a lot at once. Wait a while and try again.",
                context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var wait) ? wait : TimeSpan.FromMinutes(1));
            options.AddPolicy(RateLimitPolicies.Login, context => PerClientIp(context, limits => limits.LoginPerMinute));
            options.AddPolicy(RateLimitPolicies.Signup, context => PerClientIp(context, limits => limits.SignupPerMinute));
            options.AddPolicy(RateLimitPolicies.Passive, context => PerClientIp(context, limits => limits.PassivePerMinute));
            options.AddPolicy(RateLimitPolicies.Posts, context => PerMember(context, _ => PostsPerHour, TimeSpan.FromHours(1)));
            options.AddPolicy(RateLimitPolicies.Writes, context => PerMember(context, _ => WritesPerMinute, TimeSpan.FromMinutes(1)));
            options.AddPolicy(RateLimitPolicies.Uploads, context => PerMember(context, limits => limits.UploadsPerHour, TimeSpan.FromHours(1)));
        });

        // Every browser request arrives through the website. Trust one X-Forwarded-For hop, by default only from
        // loopback.
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            options.ForwardLimit = 1;
        });

        return services;
    }

    private static RateLimitPartition<string> PerClientIp(HttpContext context, Func<RateLimitOptions, int> limit) =>
        FixedWindow(context, ClientIp(context), limit, TimeSpan.FromMinutes(1));

    /// <summary>
    /// Per member, since many people can share one address. Authentication has to run first.
    /// </summary>
    private static RateLimitPartition<string> PerMember(
        HttpContext context, Func<RateLimitOptions, int> limit, TimeSpan window)
    {
        var key = context.User.FindUserId() is { } userId
            ? string.Create(CultureInfo.InvariantCulture, $"user:{userId}")
            : ClientIp(context);
        return FixedWindow(context, key, limit, window);
    }

    /// <summary>Unknown addresses share one allowance instead of going unlimited.</summary>
    private static string ClientIp(HttpContext context) =>
        $"ip:{context.Connection.RemoteIpAddress?.ToString() ?? "unknown"}";

    private static RateLimitPartition<string> FixedWindow(
        HttpContext context, string partitionKey, Func<RateLimitOptions, int> limit, TimeSpan window)
    {
        var limits = context.RequestServices.GetRequiredService<IOptions<RateLimitOptions>>().Value;
        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey,
            _ => new FixedWindowRateLimiterOptions { PermitLimit = limit(limits), Window = window, QueueLimit = 0 });
    }
}
