namespace Sparks.Api.Common.Email;

public sealed record EmailMessage(string To, string Subject, string Body);

public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken ct);
}

/// <summary>Logs the body only in development, because the reset link is in it.</summary>
public sealed class LoggingEmailSender(IHostEnvironment environment, ILogger<LoggingEmailSender> logger) : IEmailSender
{
    public Task SendAsync(EmailMessage message, CancellationToken ct)
    {
        if (environment.IsDevelopment())
        {
            logger.LogInformation(
                "Email (not sent; development)\nTo: {To}\nSubject: {Subject}\n\n{Body}",
                message.To, message.Subject, message.Body);
        }
        else
        {
            logger.LogWarning("No email provider is configured; an email was dropped");
        }

        return Task.CompletedTask;
    }
}
