# Sparks API

ASP.NET Core on .NET 10, Entity Framework Core and SQL Server. To run it, start with the [main README](../../README.md#run-it).

## Tables

```mermaid
erDiagram
    users ||--o{ posts : writes
    users ||--o{ comments : writes
    posts ||--o{ comments : has
    comments |o--o{ comments : "replies to"
    users ||--o{ post_likes : likes
    posts ||--o{ post_likes : "liked in"
    users ||--o{ comment_likes : likes
    comments ||--o{ comment_likes : "liked in"
    users ||--o{ follows : follows
    users ||--o{ conversations : "is in"
    conversations ||--o{ messages : holds
    users ||--o{ messages : sends
    posts |o--o{ messages : "shared in"
    uploads |o--o| posts : "shown on"
    uploads |o--o| users : "avatar of"
    users ||--o{ sessions : "signed in on"
    sessions ||--o{ refresh_tokens : issues
    refresh_tokens |o--o| refresh_tokens : "replaced by"
    users ||--o{ password_reset_tokens : requests
```

A spark is a row in `posts`. One more table, `ai_usage`, counts drafts and pictures per day.

- A like or a follow is keyed by its pair, so it can't exist twice. A conversation stores the lower user id first, so two people share one.
- Like and comment counts are worked out when they're read, so they can't drift.
- Unread activity is one time per member: anything after `activity_read_at` is unread.
- Refresh and reset tokens are stored only as SHA-256 hashes.
- Deleting a spark deletes its comments and likes. A message that shared it stays, without the spark. Nothing cascades from `users`: deleting an account clears each table itself, in one transaction.

In development the API applies migrations when it starts.

## Pictures

Every picture is drawn again from its pixels before it's stored: upright, at most 2048 pixels a side (512 for a profile picture), and without what a camera writes into its files. The file goes to a private bucket through the S3 API, and the API serves it under `/files`.

`docker compose` starts a local bucket, SeaweedFS, and `scripts/setup-dev.sh` points the API at it. To use Cloudflare R2 instead, make a bucket with public access off and an API token with Object Read & Write on that bucket, then:

```bash
cd src/backend/Sparks.Api
dotnet user-secrets set "Storage:S3:ServiceUrl" "https://<account id>.r2.cloudflarestorage.com"
dotnet user-secrets set "Storage:S3:Bucket" "<bucket>"
dotnet user-secrets set "Storage:S3:AccessKeyId" "<access key id>"
dotnet user-secrets set "Storage:S3:SecretAccessKey" "<secret access key>"
```

To keep pictures in a folder, set `Storage:Provider` to `Local`.

## AI

Drafts come from written samples and pictures are painted gradients until you add keys. Google Gemini writes and Cloudflare Workers AI paints; both have a free tier.

```bash
cd src/backend/Sparks.Api
dotnet user-secrets set "Ai:TextProvider" "Gemini"
dotnet user-secrets set "Ai:Gemini:ApiKey" "<key from Google AI Studio>"
dotnet user-secrets set "Ai:ImageProvider" "Cloudflare"
dotnet user-secrets set "Ai:Cloudflare:AccountId" "<account id>"
dotnet user-secrets set "Ai:Cloudflare:ApiToken" "<Workers AI token>"
```

A member gets 20 drafts and pictures a day and everyone together 150 (`Ai:DailyPerMember`, `Ai:DailyForEveryone`).

## The demo

`dotnet run -- seed` adds eight members who share one password, stored as `Seed:Password` in user-secrets. "Try the demo" signs a visitor in as one of them without it. It shows only while `Demo:SignIn` is on, as `launchSettings.json` sets it for local runs. Leave it off for any database with real members.
