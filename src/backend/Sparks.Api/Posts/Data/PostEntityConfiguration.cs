using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Sparks.Api.Common.Constants;
using Sparks.Api.Storage.Data;

namespace Sparks.Api.Posts.Data;

internal sealed class PostEntityConfiguration : IEntityTypeConfiguration<PostEntity>
{
    public void Configure(EntityTypeBuilder<PostEntity> builder)
    {
        // A kind added to the enum reaches the constraint with the next migration.
        var kinds = string.Join(", ", Enum.GetNames<SparkKind>().Select(name => $"'{name}'"));
        builder.ToTable("posts", table => table.HasCheckConstraint("ck_posts_kind", $"[kind] IN ({kinds})"));

        builder.Property(post => post.Kind).HasMaxLength(20);
        builder.Property(post => post.Body).HasMaxLength(InputLimits.PostBodyMaxLength);
        builder.Property(post => post.ImageKey).HasMaxLength(InputLimits.StorageKeyMaxLength);
        builder.Property(post => post.ImageDescription).HasMaxLength(InputLimits.ImageDescriptionMaxLength);
        builder.Property(post => post.AiPrompt).HasMaxLength(InputLimits.AiPromptMaxLength);

        // Nothing cascades from users, as SQL Server allows one cascade path to a table (AccountService).
        builder.HasOne(post => post.Author)
            .WithMany()
            .HasForeignKey(post => post.AuthorId)
            .OnDelete(DeleteBehavior.Restrict);

        // The upload can't be forgotten while a post shows it.
        builder.HasOne<UploadEntity>()
            .WithOne()
            .HasForeignKey<PostEntity>(post => post.ImageKey)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(post => new { post.AuthorId, post.Id });
        builder.HasIndex(post => new { post.Kind, post.Id });
        builder.HasIndex(post => post.CreatedAt);

        // An image belongs to one post and is deleted with it. EF Core filters out the nulls.
        builder.HasIndex(post => post.ImageKey).IsUnique();
    }
}
