namespace Sparks.Api.Posts.Data;

/// <summary>Stored by name, and a check constraint allows only these names.</summary>
public enum SparkKind
{
    Regular,
    MovieScript,
    BookPlot,
    Artwork,
    Fashion,
    Photography,
    Haiku,
    Quote,
    Joke,
    Aphorism,
}
