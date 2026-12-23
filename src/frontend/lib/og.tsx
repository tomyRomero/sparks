import "server-only";

import { apiUrl } from "@/lib/api/config";

// Link previews: the cards a link unfolds into on LinkedIn, Slack or iMessage.
// The renderer reads inline styles only, needs flex on anything with more
// than one child, and has no CSS variables, so its colours are spelled out.

export const ogSize = { width: 1200, height: 630 };

/** The light theme's, from globals.css. */
export const ogColors = {
  wall: "#ffffff",
  ink: "#14161b",
  soft: "#5a606c",
  blue: "#0060d4",
};

type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 500 | 700; style: "normal" };

const fonts = new Map<string, Promise<ArrayBuffer | null>>();

/**
 * One weight of a Google font as TrueType, the format the renderer reads,
 * kept for the life of the server. Null when it can't be had; the image then
 * uses the renderer's built-in font rather than failing.
 */
function googleFont(family: string, weight: number): Promise<ArrayBuffer | null> {
  const key = `${family}:${weight}`;
  let font = fonts.get(key);
  if (!font) {
    font = (async () => {
      try {
        const query = new URLSearchParams({ family: `${family}:wght@${weight}` });
        const css = await (await fetch(`https://fonts.googleapis.com/css2?${query}`, timeout())).text();
        const url = /src: url\((.+?)\) format\('(?:truetype|opentype)'\)/.exec(css)?.[1];
        if (!url) return null;
        const file = await fetch(url, timeout());
        return file.ok ? await file.arrayBuffer() : null;
      } catch {
        return null;
      }
    })();
    fonts.set(key, font);
    // A failure isn't kept, so the next image tries again.
    void font.then((data) => data ?? fonts.delete(key));
  }
  return font;
}

const faces = [
  ["Instrument Sans", 500],
  ["Instrument Sans", 700],
  ["Bricolage Grotesque", 700],
  ["Newsreader", 500],
  ["Agbalumo", 400],
] as const;

/** The app's own faces, by the names Google gives them. */
export async function ogFonts(): Promise<OgFont[]> {
  const loaded = await Promise.all(
    faces.map(async ([name, weight]) => ({ name, weight, data: await googleFont(name, weight) })),
  );
  return loaded.flatMap(({ name, weight, data }) => (data ? [{ name, weight, data, style: "normal" as const }] : []));
}

/**
 * A picture the API serves, as a data URL, fetched here so a slow or missing
 * one leaves the card without it instead of failing. Only PNG and JPEG: the
 * renderer can't draw WebP, and a GIF would show its first frame at best.
 */
export async function ogPicture(path: string | null): Promise<string | null> {
  const type = path && /\.(png|jpe?g)$/i.exec(path)?.[1].toLowerCase();
  if (!type) return null;
  try {
    const response = await fetch(`${apiUrl}${path}`, timeout());
    if (!response.ok) return null;
    const data = Buffer.from(await response.arrayBuffer()).toString("base64");
    return `data:image/${type === "png" ? "png" : "jpeg"};base64,${data}`;
  } catch {
    return null;
  }
}

function timeout(): RequestInit {
  return { signal: AbortSignal.timeout(4000) };
}

export function OgBolt({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path
        d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"
        fill="#fff"
      />
    </svg>
  );
}

/** The mark and the name, as the site's head has them. */
export function OgLogo({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.26 }}>
      <div
        style={{
          display: "flex",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: size * 0.28,
          backgroundColor: ogColors.blue,
        }}
      >
        <OgBolt size={size * 0.58} />
      </div>
      <span style={{ fontFamily: "Agbalumo", fontSize: size * 0.78, lineHeight: 1 }}>Sparks</span>
    </div>
  );
}

type OgFrameProps = {
  /** What it all stands on. */
  ground?: string;
  children: React.ReactNode;
};

export function OgFrame({ ground = ogColors.wall, children }: OgFrameProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        color: ogColors.ink,
        fontFamily: "Instrument Sans",
        fontWeight: 500,
        backgroundColor: ground,
      }}
    >
      {children}
    </div>
  );
}
