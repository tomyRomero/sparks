using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Options;
using Microsoft.Net.Http.Headers;
using Sparks.Api.Auth.Services;

namespace Sparks.Api.Auth;

public static class AuthServiceCollectionExtensions
{
    /// <summary>Every endpoint needs a signed-in user unless it's marked <c>[AllowAnonymous]</c>.</summary>
    public static IServiceCollection AddSparksAuth(this IServiceCollection services)
    {
        services.AddOptions<JwtOptions>()
            .BindConfiguration(JwtOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddOptions<DemoOptions>().BindConfiguration(DemoOptions.SectionName);

        services.AddSingleton<TokenService>();
        services.AddSingleton<AuthCookies>();
        services.AddSingleton<AccountLockout>();
        services.AddSingleton<EndedSessions>();
        services.AddScoped<DemoAccount>();
        services.AddScoped<AuthService>();
        services.AddScoped<PasswordResetService>();
        services.AddScoped<AccountService>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();

        // Read when first needed, by when a test host has set its own key.
        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>, TimeProvider>((bearer, jwt, time) =>
            {
                // Keep the short claim names (sub, sid).
                bearer.MapInboundClaims = false;
                bearer.TokenValidationParameters = TokenService.ValidationParameters(jwt.Value, time);
                bearer.Events = new JwtBearerEvents
                {
                    // Server-rendered pages send the token in the Authorization header, browsers in the cookie.
                    OnMessageReceived = context =>
                    {
                        if (!context.Request.Headers.ContainsKey(HeaderNames.Authorization))
                        {
                            context.Token = context.Request.Cookies[AuthCookies.AccessToken];
                        }

                        return Task.CompletedTask;
                    },
                    OnTokenValidated = async context =>
                    {
                        var auth = context.HttpContext.RequestServices.GetRequiredService<AuthService>();
                        if (!await auth.IsActiveAsync(context.Principal!.GetSessionId(), context.HttpContext.RequestAborted))
                        {
                            context.Fail("The session has ended.");
                        }
                    },
                };
            });

        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        return services;
    }
}
