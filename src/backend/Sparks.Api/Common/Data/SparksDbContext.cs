using Microsoft.EntityFrameworkCore;
using Sparks.Api.Ai.Data;
using Sparks.Api.Auth.Data;
using Sparks.Api.Chat.Data;
using Sparks.Api.Posts.Data;
using Sparks.Api.Storage.Data;
using Sparks.Api.Users.Data;

namespace Sparks.Api.Common.Data;

public sealed class SparksDbContext(DbContextOptions<SparksDbContext> options) : DbContext(options)
{
    public DbSet<UserEntity> Users => Set<UserEntity>();
    public DbSet<FollowEntity> Follows => Set<FollowEntity>();
    public DbSet<SessionEntity> Sessions => Set<SessionEntity>();
    public DbSet<RefreshTokenEntity> RefreshTokens => Set<RefreshTokenEntity>();
    public DbSet<PasswordResetTokenEntity> PasswordResetTokens => Set<PasswordResetTokenEntity>();
    public DbSet<PostEntity> Posts => Set<PostEntity>();
    public DbSet<PostLikeEntity> PostLikes => Set<PostLikeEntity>();
    public DbSet<CommentEntity> Comments => Set<CommentEntity>();
    public DbSet<CommentLikeEntity> CommentLikes => Set<CommentLikeEntity>();
    public DbSet<ConversationEntity> Conversations => Set<ConversationEntity>();
    public DbSet<MessageEntity> Messages => Set<MessageEntity>();
    public DbSet<UploadEntity> Uploads => Set<UploadEntity>();
    public DbSet<AiUsageEntity> AiUsage => Set<AiUsageEntity>();

    /// <summary>
    /// If the connection drops, all of the work runs again. It may only save what it made or read itself. When only the
    /// answer to a commit is lost, the work is saved twice; that's rare, and accepted. Inside another transaction it's
    /// part of that one.
    /// </summary>
    public Task<T> InTransactionAsync<T>(Func<Task<T>> work, CancellationToken ct)
    {
        if (Database.CurrentTransaction is not null)
        {
            return work();
        }

        return Database.CreateExecutionStrategy().ExecuteAsync(
            async token =>
            {
                ChangeTracker.Clear();
                await using var transaction = await Database.BeginTransactionAsync(token);
                var result = await work();
                await transaction.CommitAsync(token);
                return result;
            },
            ct);
    }

    public Task InTransactionAsync(Func<Task> work, CancellationToken ct) =>
        InTransactionAsync(
            async () =>
            {
                await work();
                return true;
            },
            ct);

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
        configurationBuilder.Properties<DateTime?>().HaveConversion<UtcDateTimeConverter>();

        // By name. The numbers change when someone reorders an enum.
        configurationBuilder.Properties<Enum>().HaveConversion<string>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(SparksDbContext).Assembly);
    }
}
