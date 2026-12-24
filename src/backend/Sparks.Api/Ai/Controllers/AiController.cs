using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Sparks.Api.Ai.Models;
using Sparks.Api.Ai.Services;
using Sparks.Api.Auth.Services;
using Sparks.Api.Storage.Models;

namespace Sparks.Api.Ai.Controllers;

[ApiController]
[Route("api/v1/ai")]
public sealed class AiController(AiService ai) : ControllerBase
{
    /// <summary>Streamed as server-sent events.</summary>
    [HttpPost("drafts")]
    public ServerSentEventsResult<SparkDraft> Draft(DraftRequest request, CancellationToken ct)
    {
        Response.OnStarting(() =>
        {
            // The website compresses what it may transform, which holds every word back until the last.
            Response.Headers.CacheControl = "no-store, no-transform";
            return Task.CompletedTask;
        });
        return TypedResults.ServerSentEvents(ai.DraftAsync(User.GetUserId(), request.Kind!.Value, request.Prompt, ct));
    }

    [HttpPost("images")]
    [ProducesResponseType<UploadedImage>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Paint(ImageRequest request, CancellationToken ct)
    {
        var image = await ai.PaintAsync(User.GetUserId(), request.Prompt, ct);
        return Created(image.Url, image);
    }
}
