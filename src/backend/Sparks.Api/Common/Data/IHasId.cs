namespace Sparks.Api.Common.Data;

/// <summary>Cursor paging orders by id, and relies on ids growing with each insert.</summary>
public interface IHasId
{
    long Id { get; }
}
