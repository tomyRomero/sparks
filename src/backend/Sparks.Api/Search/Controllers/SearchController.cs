using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sparks.Api.Auth.Services;
using Sparks.Api.Posts.Services;
using Sparks.Api.Search.Models;
using Sparks.Api.Users.Services;

namespace Sparks.Api.Search.Controllers;

[ApiController]
[Route("api/v1/search")]
public sealed class SearchController(PostService posts, UserService users) : ControllerBase
{
    [HttpGet("counts")]
    [AllowAnonymous]
    public async Task<SearchCounts> GetCounts([FromQuery] SearchCountsQuery query, CancellationToken ct) =>
        new(
            await posts.CountMatchingAsync(query.Q, ct),
            await users.CountMatchingAsync(query.Q, User.FindUserId(), ct));
}
