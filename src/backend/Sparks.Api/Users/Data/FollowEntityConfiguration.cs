using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Sparks.Api.Users.Data;

internal sealed class FollowEntityConfiguration : IEntityTypeConfiguration<FollowEntity>
{
    public void Configure(EntityTypeBuilder<FollowEntity> builder)
    {
        // The service refuses this too. The check holds whatever writes to the table.
        builder.ToTable("follows", table => table.HasCheckConstraint("ck_follows_not_self", "follower_id <> followee_id"));

        builder.HasKey(follow => new { follow.FollowerId, follow.FolloweeId });

        // Neither can cascade. Both point at users, and SQL Server allows one cascade path to a table.
        builder.HasOne(follow => follow.Follower)
            .WithMany()
            .HasForeignKey(follow => follow.FollowerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(follow => follow.Followee)
            .WithMany()
            .HasForeignKey(follow => follow.FolloweeId)
            .OnDelete(DeleteBehavior.Restrict);

        // For a member's followers, newest first, and their activity.
        builder.HasIndex(follow => new { follow.FolloweeId, follow.CreatedAt });
    }
}
