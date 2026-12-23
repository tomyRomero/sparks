namespace Sparks.Api.Auth.Models;

/// <summary>Whether a visitor can try the demo, so a page knows to offer it.</summary>
public sealed record DemoResponse(bool Available);
