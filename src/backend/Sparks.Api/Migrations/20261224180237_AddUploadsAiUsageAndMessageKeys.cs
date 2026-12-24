using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sparks.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddUploadsAiUsageAndMessageKeys : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ip_address",
                table: "sessions");

            migrationBuilder.AddColumn<string>(
                name: "image_description",
                table: "posts",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "key",
                table: "messages",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ai_usage",
                columns: table => new
                {
                    day = table.Column<DateOnly>(type: "date", nullable: false),
                    member_id = table.Column<long>(type: "bigint", nullable: false),
                    used = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_ai_usage", x => new { x.day, x.member_id });
                });

            migrationBuilder.CreateTable(
                name: "uploads",
                columns: table => new
                {
                    key = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    width = table.Column<int>(type: "int", nullable: true),
                    height = table.Column<int>(type: "int", nullable: true),
                    created_at = table.Column<DateTime>(type: "datetime2", nullable: false),
                    claimed_at = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_uploads", x => x.key);
                });

            migrationBuilder.CreateIndex(
                name: "ix_users_avatar_key",
                table: "users",
                column: "avatar_key",
                unique: true,
                filter: "[avatar_key] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_posts_created_at",
                table: "posts",
                column: "created_at");

            migrationBuilder.CreateIndex(
                name: "ix_post_likes_post_id_created_at_user_id",
                table: "post_likes",
                columns: new[] { "post_id", "created_at", "user_id" });

            migrationBuilder.CreateIndex(
                name: "ix_messages_conversation_id_sender_id",
                table: "messages",
                columns: new[] { "conversation_id", "sender_id" },
                filter: "[read_at] IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_messages_conversation_id_sender_id_key",
                table: "messages",
                columns: new[] { "conversation_id", "sender_id", "key" },
                unique: true,
                filter: "[key] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_uploads_created_at",
                table: "uploads",
                column: "created_at",
                filter: "[claimed_at] IS NULL");

            // The pictures already on sparks and profiles are in use.
            migrationBuilder.Sql(
                """
                INSERT INTO uploads ([key], created_at, claimed_at)
                SELECT image_key, created_at, created_at FROM posts WHERE image_key IS NOT NULL
                UNION ALL
                SELECT avatar_key, created_at, created_at FROM users WHERE avatar_key IS NOT NULL;
                """);

            migrationBuilder.AddForeignKey(
                name: "fk_posts_uploads_image_key",
                table: "posts",
                column: "image_key",
                principalTable: "uploads",
                principalColumn: "key",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "fk_users_uploads_avatar_key",
                table: "users",
                column: "avatar_key",
                principalTable: "uploads",
                principalColumn: "key",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_posts_uploads_image_key",
                table: "posts");

            migrationBuilder.DropForeignKey(
                name: "fk_users_uploads_avatar_key",
                table: "users");

            migrationBuilder.DropTable(
                name: "ai_usage");

            migrationBuilder.DropTable(
                name: "uploads");

            migrationBuilder.DropIndex(
                name: "ix_users_avatar_key",
                table: "users");

            migrationBuilder.DropIndex(
                name: "ix_posts_created_at",
                table: "posts");

            migrationBuilder.DropIndex(
                name: "ix_post_likes_post_id_created_at_user_id",
                table: "post_likes");

            migrationBuilder.DropIndex(
                name: "ix_messages_conversation_id_sender_id",
                table: "messages");

            migrationBuilder.DropIndex(
                name: "ix_messages_conversation_id_sender_id_key",
                table: "messages");

            migrationBuilder.DropColumn(
                name: "image_description",
                table: "posts");

            migrationBuilder.DropColumn(
                name: "key",
                table: "messages");

            migrationBuilder.AddColumn<string>(
                name: "ip_address",
                table: "sessions",
                type: "nvarchar(45)",
                maxLength: 45,
                nullable: true);
        }
    }
}
