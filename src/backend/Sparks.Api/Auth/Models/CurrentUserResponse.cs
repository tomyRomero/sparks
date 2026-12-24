using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Data;

namespace Sparks.Api.Auth.Models;

public sealed record CurrentUserResponse(
    long Id, string Username, string DisplayName, string Email, string? AvatarUrl, bool IsDemo)
{
    public static CurrentUserResponse From(UserEntity user, bool isDemo) =>
        new(user.Id, user.Username, user.DisplayName, user.Email, FileUrls.Of(user.AvatarKey), isDemo);
}
