using System.ComponentModel.DataAnnotations;

namespace Sparks.Api.Common;

/// <summary>The base of links in emails, and the one origin that may call the API from a browser.</summary>
public sealed class FrontendOptions
{
    public const string SectionName = "Frontend";

    [Required, Url]
    public string BaseUrl { get; set; } = string.Empty;

    public string Origin => new Uri(BaseUrl).GetLeftPart(UriPartial.Authority);
}
