namespace Sparks.Api.Storage.Data;

/// <summary>Files are only ever deleted by what this table says.</summary>
public class UploadEntity
{
    public required string Key { get; set; }

    /// <summary>Null for images stored before sizes were kept.</summary>
    public int? Width { get; set; }

    public int? Height { get; set; }

    public DateTime CreatedAt { get; set; }

    /// <summary>When a post or a profile took it.</summary>
    public DateTime? ClaimedAt { get; set; }
}
