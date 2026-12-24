using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Sparks.Api.Posts.Data;

internal sealed class PostLikeEntityConfiguration : IEntityTypeConfiguration<PostLikeEntity>
{
    public void Configure(EntityTypeBuilder<PostLikeEntity> builder)
    {
        builder.ToTable("post_likes");

        builder.HasKey(like => new { like.PostId, like.UserId });

        builder.HasOne(like => like.Post)
            .WithMany(post => post.Likes)
            .HasForeignKey(like => like.PostId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(like => like.User)
            .WithMany()
            .HasForeignKey(like => like.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        // For the faces beside the like count.
        builder.HasIndex(like => new { like.PostId, like.CreatedAt, like.UserId });

        // For the profile's Likes tab.
        builder.HasIndex(like => new { like.UserId, like.CreatedAt });
    }
}
