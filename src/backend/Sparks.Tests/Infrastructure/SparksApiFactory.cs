using System.Security.Cryptography;
using Docker.DotNet.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Security;
using Sparks.Api.Presence;
using Sparks.Api.Storage;
using Testcontainers.MsSql;

[assembly: AssemblyFixture(typeof(Sparks.Tests.Infrastructure.SparksApiFactory))]

namespace Sparks.Tests.Infrastructure;

/// <summary>One host and one throwaway SQL Server for the whole run. Tests create the data they need.</summary>
public sealed class SparksApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const long SqlServerMemoryBytes = 2L * 1024 * 1024 * 1024;

    // The same image and 2 GB cap as docker-compose.yml, on a random host port.
    private readonly MsSqlContainer _sql = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2025-CU11-GDR1-ubuntu-24.04")
        .WithCreateParameterModifier(container =>
        {
            container.HostConfig ??= new HostConfig();
            container.HostConfig.Memory = SqlServerMemoryBytes;
        })
        .Build();

    private readonly string _jwtSecret = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));

    public string StorageRoot { get; } = Path.Combine(Path.GetTempPath(), $"sparks-tests-{Guid.NewGuid():N}");

    public string ConnectionString =>
        new SqlConnectionStringBuilder(_sql.GetConnectionString()) { InitialCatalog = "SparksTests" }
            .ConnectionString;

    /// <summary>Built from the API's own registration, with its model and naming.</summary>
    public SparksDbContext CreateDbContext() =>
        new(Services.GetRequiredService<DbContextOptions<SparksDbContext>>());

    /// <summary>For a test whose data would get in other tests' way.</summary>
    public async Task<WebApplicationFactory<Program>> WithDatabaseAsync(string database, CancellationToken ct)
    {
        var connectionString = new SqlConnectionStringBuilder(_sql.GetConnectionString()) { InitialCatalog = database }
            .ConnectionString;
        var api = WithWebHostBuilder(builder => builder.UseSetting(
            $"ConnectionStrings:{DatabaseServiceCollectionExtensions.ConnectionStringName}", connectionString));
        await using var scope = api.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<SparksDbContext>().Database.MigrateAsync(ct);
        return api;
    }

    public async ValueTask InitializeAsync()
    {
        var cancellationToken = TestContext.Current.CancellationToken;
        await _sql.StartAsync(cancellationToken);

        await using var scope = Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<SparksDbContext>();
        await db.Database.MigrateAsync(cancellationToken);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(HostEnvironmentExtensions.Testing);
        builder.UseSetting(
            $"ConnectionStrings:{DatabaseServiceCollectionExtensions.ConnectionStringName}",
            ConnectionString);
        builder.UseSetting($"{JwtOptions.SectionName}:Secret", _jwtSecret);
        // Hosts whose clock runs ahead would delete the sessions other tests are using.
        builder.ConfigureTestServices(services =>
            services.Remove(services.Single(service => service.ImplementationType == typeof(DailyCleanup))));
        // The bucket has its own tests (S3StorageTests).
        builder.UseSetting($"{StorageOptions.SectionName}:{nameof(StorageOptions.Provider)}", nameof(StorageProvider.Local));
        builder.UseSetting($"{StorageOptions.SectionName}:{nameof(StorageOptions.LocalRoot)}", StorageRoot);

        // All tests come from one client address, and together they would trip the real limits.
        builder.UseSetting($"{RateLimitOptions.SectionName}:{nameof(RateLimitOptions.LoginPerMinute)}", "10000");
        builder.UseSetting($"{RateLimitOptions.SectionName}:{nameof(RateLimitOptions.SignupPerMinute)}", "10000");
        builder.UseSetting($"{RateLimitOptions.SectionName}:{nameof(RateLimitOptions.PassivePerMinute)}", "10000");
        builder.UseSetting($"{RateLimitOptions.SectionName}:{nameof(RateLimitOptions.UploadsPerHour)}", "10000");

        // Tests shouldn't have to wait for the real grace period.
        builder.UseSetting($"{PresenceOptions.SectionName}:{nameof(PresenceOptions.OfflineAfter)}", "00:00:00.3");
        builder.UseSetting($"{PresenceOptions.SectionName}:{nameof(PresenceOptions.SweepEvery)}", "00:00:00.1");
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _sql.DisposeAsync();
        if (Directory.Exists(StorageRoot))
        {
            Directory.Delete(StorageRoot, recursive: true);
        }
    }
}
