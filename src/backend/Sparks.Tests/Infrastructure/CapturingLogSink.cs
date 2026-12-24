using System.Collections.Concurrent;
using Serilog.Core;
using Serilog.Events;

namespace Sparks.Tests.Infrastructure;

/// <summary>Registered as a service, which the API's Serilog setup picks up through <c>ReadFrom.Services</c>.</summary>
public sealed class CapturingLogSink : ILogEventSink
{
    private readonly ConcurrentQueue<LogEvent> _events = new();

    public IReadOnlyCollection<LogEvent> Events => _events;

    public void Emit(LogEvent logEvent) => _events.Enqueue(logEvent);
}
