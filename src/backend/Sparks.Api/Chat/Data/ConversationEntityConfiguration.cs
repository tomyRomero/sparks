using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Sparks.Api.Chat.Data;

internal sealed class ConversationEntityConfiguration : IEntityTypeConfiguration<ConversationEntity>
{
    public void Configure(EntityTypeBuilder<ConversationEntity> builder)
    {
        // With the lower id first, (A, B) and (B, A) are the same row. It also rules out a conversation with
        // yourself.
        builder.ToTable("conversations", table =>
            table.HasCheckConstraint("ck_conversations_user_order", "[user_a_id] < [user_b_id]"));

        builder.HasOne(conversation => conversation.UserA)
            .WithMany()
            .HasForeignKey(conversation => conversation.UserAId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(conversation => conversation.UserB)
            .WithMany()
            .HasForeignKey(conversation => conversation.UserBId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(conversation => new { conversation.UserAId, conversation.UserBId }).IsUnique();
        // The unique index above only helps when the user is A.
        builder.HasIndex(conversation => conversation.UserBId);
    }
}
