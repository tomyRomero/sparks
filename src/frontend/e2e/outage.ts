import { type ChildProcess, spawn } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

const author = { id: 1, username: "mira_vale", displayName: "Mira Vale", avatarUrl: null };

const answers: Record<string, unknown> = {
  "/api/v1/conversations": { items: [], nextCursor: null },
  "/api/v1/auth/me": { ...author, email: "mira@sparks.test" },
  "/api/v1/posts": {
    items: [
      {
        id: 7,
        kind: "regular",
        body: "The lights came back on.",
        imageUrl: null,
        aiPrompt: null,
        createdAt: "2026-09-30T12:00:00Z",
        editedAt: null,
        author,
        likeCount: 0,
        commentCount: 0,
        likedByMe: false,
        likers: [],
        lastComments: [],
      },
    ],
    nextCursor: null,
  },
};

/** An API that can fail and recover, and a copy of the built web app that talks to it. */
export class Outage {
  /** Which of the API's paths fail right now. */
  fails: (path: string) => boolean = () => false;
  url = "";
  private api?: Server;
  private web?: ChildProcess;

  async start() {
    this.api = createServer((request, response) => {
      const { pathname } = new URL(request.url ?? "/", "http://api");
      const status = this.fails(pathname) ? 503 : pathname in answers ? 200 : 404;
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(status === 200 ? answers[pathname] : {}));
    });
    const apiPort = await listen(this.api);

    // A port nothing holds right now, for the web app to take.
    const probe = createServer();
    const webPort = await listen(probe);
    await new Promise((closed) => probe.close(closed));

    this.url = `http://localhost:${webPort}`;
    this.web = spawn("node_modules/.bin/next", ["start", "-p", String(webPort), "-H", "localhost"], {
      env: { ...process.env, API_URL: `http://localhost:${apiPort}` },
      stdio: "ignore",
    });
    for (let attempt = 0; attempt < 100; attempt++) {
      if (
        await fetch(`${this.url}/sign-in`).then(
          ({ ok }) => ok,
          () => false,
        )
      )
        return;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error("The web app didn't start.");
  }

  stop() {
    this.web?.kill();
    this.api?.close();
  }
}

function listen(server: Server): Promise<number> {
  return new Promise((resolve) => {
    server.listen(0, "localhost", () => resolve((server.address() as AddressInfo).port));
  });
}
