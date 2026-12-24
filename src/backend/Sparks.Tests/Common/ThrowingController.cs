using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Sparks.Tests.Common;

[ApiController]
[AllowAnonymous]
[Route(Path)]
public sealed class ThrowingController : ControllerBase
{
    public const string Path = "test/throw";
    public const string AfterAbortPath = $"{Path}/after-abort";

    /// <summary>Stands in for internal detail that must never reach a client.</summary>
    public const string SecretMessage = "internal detail 7f3a9c: db-host-7 query plan";

    [HttpGet]
    public IActionResult Throw() => throw new InvalidOperationException(SecretMessage);

    /// <summary>
    /// Throws something other than an <see cref="OperationCanceledException"/>, as SqlClient does when a request's
    /// token cancels a query.
    /// </summary>
    [HttpGet("after-abort")]
    public async Task<IActionResult> ThrowAfterAbort([FromServices] RequestProbe probe)
    {
        probe.Started.TrySetResult();
        try
        {
            // With a limit. A host that never signals the abort should fail the test, not hang it.
            await Task.Delay(TimeSpan.FromSeconds(10), HttpContext.RequestAborted);
        }
        catch (OperationCanceledException)
        {
        }

        throw new InvalidOperationException(SecretMessage);
    }
}
