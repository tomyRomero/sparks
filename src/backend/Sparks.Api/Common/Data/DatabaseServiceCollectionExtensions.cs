using Microsoft.EntityFrameworkCore;

namespace Sparks.Api.Common.Data;

public static class DatabaseServiceCollectionExtensions
{
    public const string ConnectionStringName = "SparksDb";

    /// <summary>
    /// A serverless database pauses when nobody uses it, and the first query takes about a minute to wake it. This many
    /// tries wait a minute and a half.
    /// </summary>
    private const int MaxRetries = 7;

    /// <summary>
    /// A context per request, and a factory for work that outlives one. The connection string is read late, for test
    /// hosts that bring their own database.
    /// </summary>
    public static IServiceCollection AddSparksDatabase(this IServiceCollection services) =>
        services.AddDbContextFactory<SparksDbContext>((provider, options) =>
        {
            var connectionString = provider.GetRequiredService<IConfiguration>()
                .GetConnectionString(ConnectionStringName);
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                throw new InvalidOperationException(
                    $"ConnectionStrings:{ConnectionStringName} is not configured. " +
                    "For local development, run scripts/setup-dev.sh.");
            }

            options
                .UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure(MaxRetries))
                .UseSnakeCaseNamingConvention();
        });

    /// <summary>Development only.</summary>
    public static async Task MigrateDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<SparksDbContext>();
        await db.Database.MigrateAsync(app.Lifetime.ApplicationStopping);
    }
}
