namespace Sparks.Api.Common;

public static class HostEnvironmentExtensions
{
    public const string Testing = "Testing";

    /// <summary>Everything except Development and the test host. An environment added later starts out strict.</summary>
    public static bool IsRealEnvironment(this IHostEnvironment environment) =>
        !environment.IsDevelopment() && !environment.IsEnvironment(Testing);
}
