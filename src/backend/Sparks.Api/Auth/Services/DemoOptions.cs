namespace Sparks.Api.Auth.Services;

public sealed class DemoOptions
{
    public const string SectionName = "Demo";

    /// <summary>Only for a database that holds nothing but demo data, since every visitor shares one member.</summary>
    public bool SignIn { get; set; }
}
