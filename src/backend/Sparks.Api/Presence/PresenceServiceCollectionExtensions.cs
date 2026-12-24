using Sparks.Api.Presence.Services;

namespace Sparks.Api.Presence;

public static class PresenceServiceCollectionExtensions
{
    public static IServiceCollection AddSparksPresence(this IServiceCollection services)
    {
        services.AddOptions<PresenceOptions>()
            .BindConfiguration(PresenceOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddSingleton<PresenceTracker>();
        services.AddScoped<PresenceService>();
        services.AddHostedService<PresenceSweeper>();
        return services;
    }
}
