namespace Sparks.Api.Auth.Services;

/// <summary>The seeded demo's settings (configuration section <c>Demo</c>).</summary>
public sealed class DemoOptions
{
    public const string SectionName = "Demo";

    /// <summary>
    /// Lets anyone sign in as the main demo member with one press. Only for a
    /// database that holds nothing but demo data: visitors share that member.
    /// </summary>
    public bool SignIn { get; set; }
}
