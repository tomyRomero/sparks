using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Sparks.Api.Ai.Data;

internal sealed class AiUsageEntityConfiguration : IEntityTypeConfiguration<AiUsageEntity>
{
    public void Configure(EntityTypeBuilder<AiUsageEntity> builder)
    {
        builder.ToTable("ai_usage");
        builder.HasKey(usage => new { usage.Day, usage.MemberId });
    }
}
