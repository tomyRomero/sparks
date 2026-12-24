using System.ComponentModel.DataAnnotations;

namespace Sparks.Api.Storage;

public sealed class StorageOptions
{
    public const string SectionName = "Storage";

    public StorageProvider Provider { get; set; } = StorageProvider.S3;

    /// <summary>Relative to the API's content root unless absolute.</summary>
    [Required]
    public string LocalRoot { get; set; } = "App_Data/files";
}

public enum StorageProvider
{
    S3,

    /// <summary>For tests and working offline.</summary>
    Local,
}

public sealed class S3StorageOptions
{
    public const string SectionName = "Storage:S3";

    /// <summary>For R2, <c>https://&lt;account id&gt;.r2.cloudflarestorage.com</c>.</summary>
    [Required, Url]
    public string ServiceUrl { get; set; } = string.Empty;

    [Required]
    public string Bucket { get; set; } = string.Empty;

    [Required]
    public string AccessKeyId { get; set; } = string.Empty;

    [Required]
    public string SecretAccessKey { get; set; } = string.Empty;

    /// <summary>R2 takes <c>auto</c>. AWS needs the bucket's own region.</summary>
    [Required]
    public string Region { get; set; } = "auto";
}
