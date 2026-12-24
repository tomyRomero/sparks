using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Cors.Infrastructure;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using Serilog;
using Sparks.Api.Activity.Services;
using Sparks.Api.Ai;
using Sparks.Api.Auth;
using Sparks.Api.Chat.Services;
using Sparks.Api.Common;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Email;
using Sparks.Api.Common.Errors;
using Sparks.Api.Common.Health;
using Sparks.Api.Common.Security;
using Sparks.Api.Posts.Services;
using Sparks.Api.Presence;
using Sparks.Api.Realtime;
using Sparks.Api.Seeding;
using Sparks.Api.Storage;
using Sparks.Api.Users.Services;

// Catches failures before the host's logger exists.
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    // Options start with a dash. Without this, a mistyped "seed" would start the server.
    if (args is [not ['-', ..] and not "seed", ..])
    {
        Log.Error("There's no command {Command}. The only one is seed, which loads the demo", args[0]);
        return 1;
    }

    var builder = WebApplication.CreateBuilder(args);

    // preserveStaticLogger: otherwise Serilog freezes the static logger and parallel test hosts fail to start.
    builder.Host.UseSerilog(
        (context, services, logger) => logger
            .ReadFrom.Configuration(context.Configuration)
            .ReadFrom.Services(services)
            .Enrich.FromLogContext()
            .WriteTo.Console(
                outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj} {TraceId}{NewLine}{Exception}"),
        preserveStaticLogger: true);

    // Every error carries a code, its own or its status's name, and the trace id its log lines end with.
    builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
    {
        var problem = context.ProblemDetails;
        problem.Extensions["traceId"] = Activity.Current?.TraceId.ToString();
        problem.Extensions.TryAdd("code", problem is HttpValidationProblemDetails
            ? "VALIDATION_FAILED"
            : ReasonPhrases.GetReasonPhrase(problem.Status ?? 500).ToUpperInvariant().Replace(' ', '_'));
    });
    builder.Services.AddExceptionHandler<AbortedRequestHandler>();
    builder.Services.AddExceptionHandler<ApiExceptionHandler>();

    builder.Services.AddSparksDatabase();
    builder.Services.AddSparksStorage(builder.Configuration);

    builder.Services.AddOptions<FrontendOptions>()
        .BindConfiguration(FrontendOptions.SectionName)
        .ValidateDataAnnotations()
        .ValidateOnStart();
    builder.Services.AddSingleton<IEmailSender, LoggingEmailSender>();

    // Injected so tests can move time forward.
    builder.Services.AddSingleton(TimeProvider.System);
    builder.Services.AddSparksAuth();
    builder.Services.AddSparksRateLimiting(builder.Environment);
    builder.Services.AddCors();
    builder.Services.AddOptions<CorsOptions>()
        .Configure<IOptions<FrontendOptions>>((cors, frontend) => cors.AddDefaultPolicy(policy => policy
            .WithOrigins(frontend.Value.Origin)
            .AllowCredentials()
            .AllowAnyHeader()
            .AllowAnyMethod()));

    builder.WebHost.ConfigureKestrel(kestrel => kestrel.AddServerHeader = false);
    // Validation errors use the JSON field name ("email"), not "Email".
    builder.Services.AddControllers(mvc =>
            mvc.ModelMetadataDetailsProviders.Add(new SystemTextJsonValidationMetadataProvider()))
        .AddJsonOptions(json => UseApiJson(json.JsonSerializerOptions));
    builder.Services.AddOpenApi();

    // In memory, for the rankings everyone shares.
    builder.Services.AddHybridCache();
    builder.Services.AddScoped<PostService>();
    builder.Services.AddScoped<CommentService>();
    builder.Services.AddScoped<PostNotifier>();
    builder.Services.AddScoped<UserService>();
    builder.Services.AddScoped<FollowService>();
    builder.Services.AddScoped<ActivityService>();
    builder.Services.AddScoped<ActivityNotifier>();
    builder.Services.AddScoped<ChatService>();
    builder.Services.AddHostedService<DailyCleanup>();
    builder.Services.AddSparksHealthChecks();

    builder.Services.AddSparksAi(builder.Configuration);

    // Live events carry the same shapes as responses.
    builder.Services.AddSignalR().AddJsonProtocol(json => UseApiJson(json.PayloadSerializerOptions));
    builder.Services.AddSingleton<IUserIdProvider, UserIdProvider>();
    builder.Services.AddSingleton<SessionConnections>();
    builder.Services.AddSparksPresence();

    var app = builder.Build();

    if (app.Environment.IsDevelopment())
    {
        await app.MigrateDatabaseAsync();
    }

    if (args is ["seed", ..])
    {
        return await app.SeedDemoDataAsync();
    }

    // Order matters. Forwarded headers come first for the real client IP, logging sits outside the exception handler
    // to see the final status, and security headers sit inside it so errors get them too.
    app.UseForwardedHeaders();
    // The host's logger, not the bootstrap one.
    app.UseSerilogRequestLogging(options => options.Logger = app.Services.GetRequiredService<Serilog.ILogger>());
    app.UseExceptionHandler(new ExceptionHandlerOptions
    {
        // An ApiException or an aborted request isn't an error.
        SuppressDiagnosticsCallback = context =>
            context.ExceptionHandledBy == ExceptionHandledType.ExceptionHandlerService,
    });
    app.UseStatusCodePages();
    app.UseMiddleware<SecurityHeadersMiddleware>();
    if (app.Environment.IsRealEnvironment())
    {
        app.UseHsts();
    }

    if (app.Environment.IsDevelopment())
    {
        app.MapOpenApi().AllowAnonymous();
    }

    app.UseCors();
    app.UseMiddleware<OriginCheckMiddleware>();
    // Before the limiter, which counts per member.
    app.UseAuthentication();
    app.UseRateLimiter();
    app.UseAuthorization();
    app.MapControllers();
    // Clients reconnect with a fresh token when theirs expires.
    app.MapHub<RealtimeHub>(RealtimeHub.Path, hub => hub.CloseOnAuthenticationExpiration = true);
    app.MapSparksHealthEndpoints();

    await app.RunAsync();
    return 0;
}
// EF Core's design-time tools abort the host on purpose.
catch (Exception ex) when (ex is not HostAbortedException)
{
    Log.Fatal(ex, "Sparks API failed to start");
    return 1;
}
finally
{
    await Log.CloseAndFlushAsync();
}

// Names only. A number could be an undefined value.
static void UseApiJson(JsonSerializerOptions json) =>
    json.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false));
