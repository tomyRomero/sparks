using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Sparks.Api.Common.Constants;

namespace Sparks.Api.Storage.Data;

internal sealed class UploadEntityConfiguration : IEntityTypeConfiguration<UploadEntity>
{
    public void Configure(EntityTypeBuilder<UploadEntity> builder)
    {
        builder.ToTable("uploads");

        builder.HasKey(upload => upload.Key);
        builder.Property(upload => upload.Key).HasMaxLength(InputLimits.StorageKeyMaxLength);

        // For the sweep, which only looks at images nothing uses.
        builder.HasIndex(upload => upload.CreatedAt).HasFilter("[claimed_at] IS NULL");
    }
}
