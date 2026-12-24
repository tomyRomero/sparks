<img src="./src/frontend/app/icon.svg" alt="" width="88" align="right">

# Sparks

Sparks is a small social network for creative ideas: people post film pitches, haiku, jokes and photos, then talk about them in comments and live messages. The website is Next.js and TypeScript; behind it, an ASP.NET Core API on SQL Server holds the data, sign-in, pictures and AI drafts.

<table>
  <tr>
    <td><img src="./images/screenshots/home.png" alt="The home page as a visitor sees it, with the book Where the Atlas Stops and two comments beside it"></td>
    <td><img src="./images/screenshots/wall.png" alt="Maria's wall, where a film poster, a note and a haiku hang side by side"></td>
  </tr>
  <tr>
    <td><img src="./images/screenshots/film-dark.png" alt="The film The Last Signal opened in dark mode, with its poster, its story and the comments"></td>
    <td><img src="./images/screenshots/drafting-with-ai.png" alt="A film drafted with AI from the idea &quot;a suitcase nobody packed&quot;, ready to post"></td>
  </tr>
  <tr>
    <td><img src="./images/screenshots/search.png" alt="A search for the word time, which finds an artwork, an aphorism, a note and a haiku"></td>
    <td><img src="./images/screenshots/messages.png" alt="A conversation with Sofia, in which Maria shares one of her notes"></td>
  </tr>
  <tr>
    <td><img src="./images/screenshots/activity.png" alt="Activity, with the replies, follows, comments and likes Maria received"></td>
    <td><img src="./images/screenshots/artwork-dark.png" alt="A framed painting of a clock in the sea, opened in dark mode with its comments"></td>
  </tr>
</table>

<p align="center">
  <img src="./images/screenshots/phone-home.png" alt="The home page on a phone, with the members along the top and the newest spark below" width="220">
  <img src="./images/screenshots/phone-spark-dark.png" alt="The Last Signal on a phone, in dark mode" width="220">
  <img src="./images/screenshots/phone-chat-dark.png" alt="The conversation with Sofia on a phone, in dark mode" width="220">
</p>

## Worth opening in the code

- [`AuthService.cs`](src/backend/Sparks.Api/Auth/Services/AuthService.cs) copes with refresh tokens that race. A page and its data calls often send the same token at the same moment. One conditional update picks a winner, and the others still get an access token. A token that comes back after its replacement was used counts as stolen, and every session of that member ends.
- [`ActivityService.cs`](src/backend/Sparks.Api/Activity/Services/ActivityService.cs) reads likes, comments, replies and follows from four tables as one grouped, paged query. Since no single id orders the result, the cursor carries the whole sort key. Nothing is copied into a notifications table. Take back a like, and the notice goes with it.
- [`CommentService.cs`](src/backend/Sparks.Api/Posts/Services/CommentService.cs) deletes a comment with everything under it. SQL Server won't cascade through a table that points at itself. One recursive statement does it instead, and its locks make a reply written at that moment wait, then get a 404.
- [`PostReading.cs`](src/backend/Sparks.Api/Posts/Services/PostReading.cs) reads a page of the feed, with who liked each spark and its last comments. It reads the page first, then the likes and comments of the sparks on it in two more queries.
- [`UploadRegister.cs`](src/backend/Sparks.Api/Storage/Services/UploadRegister.cs) keeps track of pictures. Each has a row, claimed in the transaction that puts it on a spark. A background job deletes a picture nothing uses once it's a day old.
- [`ChatService.cs`](src/backend/Sparks.Api/Chat/Services/ChatService.cs) and [`outbox.ts`](src/frontend/lib/queries/outbox.ts) keep a message from sending twice. The browser gives it a key first, and a unique index turns away a second copy. Trying again after a lost reply is safe.

## How it fits together

The browser only talks to the website. Next.js passes `/api/v1`, `/files` and `/hubs` on to the API ([`next.config.ts`](src/frontend/next.config.ts)), which keeps everything on one origin and lets the HttpOnly session cookies go along. [`proxy.ts`](src/frontend/proxy.ts) renews an expired session before the page renders.

The server renders the first page of each list as the signed-in member, and TanStack Query takes over in the browser. Every write is an ordinary request. SignalR only tells open tabs what's new and who is typing. An AI draft arrives as server-sent events, and its words show as they're written.

The API has a folder per feature in `src/backend/Sparks.Api`. Its tables, picture storage and AI setup are in [its own README](src/backend/README.md). On the website, routes are in `src/frontend/app`, components are grouped by feature, and `lib` has the API client, the cache and the live connection.

## Kept simple

- Who's online, sign-in lockouts and rate limits are kept in memory, so the API runs as a single instance.
- Search uses `LIKE`, which scans the table. With many more sparks it would need full-text indexing.
- There's no mail provider. Password reset emails are printed in the API's console.
- An uploaded GIF keeps only its first frame.

## Run it

You need [Docker](https://www.docker.com/), the [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Node.js 24](https://nodejs.org/). SQL Server takes 2 GB of Docker's memory and only comes for x86-64, so on Apple silicon turn on Rosetta in Docker Desktop's settings first. On Windows, run the commands in Git Bash.

```bash
git clone https://github.com/tomyRomero/sparks
cd sparks
./scripts/setup-dev.sh                                # makes local passwords and keys
docker compose up -d --wait                           # SQL Server and a bucket for pictures
dotnet run --project src/backend/Sparks.Api -- seed   # demo members, sparks and chats
dotnet run --project src/backend/Sparks.Api           # the API, on port 5100
```

Then, in a second terminal:

```bash
cd src/frontend
npm ci
npm run dev
```

Open http://localhost:3100 and press "Try the demo" to look around as Maria, one of the demo members. The first `docker compose up` can take a few minutes on Apple silicon. AI drafts come from built-in samples until you [add your own keys](src/backend/README.md#ai).

## Tests

`dotnet test --solution sparks.slnx` calls the API over HTTP, against a real SQL Server and bucket in throwaway containers. Docker has to be running. In `src/frontend`, `npm test` runs the website's unit tests, and `npm run e2e` drives your installed Chrome through the running site, checking accessibility in light and dark. GitHub Actions runs all of them on every pull request, along with a Lighthouse budget.

## License

[MIT](LICENSE). Made by Tomy F. Romero: [LinkedIn](https://www.linkedin.com/in/tomyromero/), [portfolio](https://tomyromero.vercel.app), tomyfletcher99@hotmail.com.
