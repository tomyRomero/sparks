using Sparks.Api.Common.Errors;

namespace Sparks.Api.Posts.Services;

internal static class PostErrors
{
    public static ApiException SignInForFollowing() =>
        ApiException.Unauthorized("SIGN_IN_REQUIRED", "Sign in to see sparks from the people you follow.");

    public static ApiException PostNotFound() =>
        ApiException.NotFound("POST_NOT_FOUND", "That spark doesn’t exist.");

    public static ApiException NotYourPost() =>
        ApiException.Forbidden("NOT_YOUR_POST", "Only the author can change this spark.");

    public static ApiException InvalidImage() =>
        ApiException.BadRequest("INVALID_IMAGE", "That picture isn’t one you uploaded.");

    public static ApiException ImageAlreadyUsed() =>
        ApiException.Conflict("IMAGE_ALREADY_USED", "That picture is already on another spark.");

    public static ApiException CommentNotFound() =>
        ApiException.NotFound("COMMENT_NOT_FOUND", "That comment doesn’t exist.");

    public static ApiException NotYourComment() =>
        ApiException.Forbidden("NOT_YOUR_COMMENT", "Only the author can change this comment.");
}
