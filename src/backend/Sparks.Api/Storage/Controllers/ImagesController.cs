using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Security;
using Sparks.Api.Storage.Models;
using Sparks.Api.Storage.Services;

namespace Sparks.Api.Storage.Controllers;

[ApiController]
[Route("api/v1/images")]
public sealed class ImagesController(ImageUploadService images) : ControllerBase
{
    [HttpPost]
    [RequestSizeLimit(ImageUse.MaxRequestBytes)]
    [EnableRateLimiting(RateLimitPolicies.Uploads)]
    [ProducesResponseType<UploadedImage>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Upload(IFormFile file, CancellationToken ct)
    {
        var key = await images.SaveAsync(file, ImageUse.Post, User.GetUserId(), ct);
        var url = FileUrls.Of(key)!;
        return Created(url, new UploadedImage(key, url));
    }
}
