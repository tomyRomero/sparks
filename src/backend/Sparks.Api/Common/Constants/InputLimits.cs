namespace Sparks.Api.Common.Constants;

/// <summary>Used by the schema and by request validation. Whatever the API accepts has to fit its column.</summary>
public static class InputLimits
{
    public const int UsernameMaxLength = 30;

    /// <summary>Without "@", a username can't be mistaken for an email.</summary>
    public const string UsernamePattern = "^[A-Za-z0-9_]{3,30}$";
    public const string UsernamePatternMessage = "Usernames are 3 to 30 letters, digits or underscores.";

    public const int DisplayNameMaxLength = 50;
    public const int BioMaxLength = 1000;

    /// <summary>The longest address SMTP allows.</summary>
    public const int EmailMaxLength = 254;

    public const int PasswordMinLength = 8;

    /// <summary>BCrypt only reads the first 72 bytes.</summary>
    public const int PasswordMaxBytes = 72;

    public const int PostBodyMaxLength = 10_000;
    public const int AiPromptMaxLength = 1000;

    /// <summary>A painted picture is described by its prompt.</summary>
    public const int ImageDescriptionMaxLength = AiPromptMaxLength;

    public const int CommentBodyMaxLength = 2000;
    public const int MessageBodyMaxLength = 2000;
    public const int SearchMaxLength = 100;

    public const int StorageKeyMaxLength = 300;
}
