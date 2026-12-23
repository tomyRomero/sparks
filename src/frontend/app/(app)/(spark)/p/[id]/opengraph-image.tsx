import { ImageResponse } from "next/og";
import { apiUrl } from "@/lib/api/config";
import type { Post, SparkKind } from "@/lib/api/types";
import { isId } from "@/lib/ids";
import { kindInfo } from "@/lib/kinds";
import { OgFrame, OgLogo, ogColors, ogFonts, ogPicture, ogSize } from "@/lib/og";
import { haikuLines, sparkPreview, splitSpark } from "@/lib/spark-text";
import { excerpt } from "@/lib/text";

const contentType = "image/png";

// The frame's 1200px less its 64px sides, and less the picture and gap beside it.
const PICTURE = 400;
const TEXT_ALONE = 1072;
const TEXT_BESIDE_PICTURE = TEXT_ALONE - PICTURE - 56;

/** What each kind stands on: the light grounds of globals.css. */
const grounds: Record<SparkKind, string> = {
  movieScript: "#ccd8dd",
  bookPlot: "#f5cbbb",
  artwork: "#bdd4cf",
  fashion: "#e5dac3",
  photography: "#bfe0e0",
  haiku: "#cfdff0",
  quote: "#d3dff3",
  joke: "#fbe8b1",
  aphorism: "#c9dcfb",
  regular: "#e6eaf0",
};

/** Public, and edits are rare: a few minutes' cache keeps crawlers from asking the API each time. */
async function getPost(id: string): Promise<Post | null> {
  if (!isId(id)) return null;
  try {
    const response = await fetch(`${apiUrl}/api/v1/posts/${id}`, { next: { revalidate: 300 } });
    return response.ok ? ((await response.json()) as Post) : null;
  } catch {
    return null;
  }
}

export async function generateImageMetadata({ params }: { params: { id: string } }) {
  const post = await getPost(params.id);
  const alt = post
    ? `${kindInfo(post.kind).label} by ${post.author.displayName}: “${sparkPreview(post.kind, post.body, 120)}”`
    : "Sparks. Share an idea before it’s finished.";
  return [{ id: "card", alt, size: ogSize, contentType }];
}

/** A spark as its link preview: its words laid out by kind, its picture, and who wrote it. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const post = await getPost((await params).id);
  const [fonts, picture, avatar] = await Promise.all([
    ogFonts(),
    ogPicture(post?.imageUrl ?? null),
    ogPicture(post?.author.avatarUrl ?? null),
  ]);

  return new ImageResponse(
    <OgFrame ground={post ? grounds[post.kind] : undefined}>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", padding: "52px 64px" }}>
        <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 56 }}>
          {post ? (
            <Words post={post} width={picture ? TEXT_BESIDE_PICTURE : TEXT_ALONE} />
          ) : (
            <span style={{ width: 900, fontSize: 88, fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.035em" }}>
              Share an idea before it’s finished.
            </span>
          )}
          {picture && (
            <img
              src={picture}
              alt=""
              width={PICTURE}
              height={PICTURE}
              style={{
                objectFit: "cover",
                border: "9px solid #fff",
                boxShadow: "0 24px 36px -12px rgba(20, 24, 34, 0.42)",
              }}
            />
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 32 }}>
          {post ? <Byline post={post} avatar={avatar} /> : <span />}
          <OgLogo size={52} />
        </div>
      </div>
    </OgFrame>,
    { ...ogSize, fonts },
  );
}

function Byline({ post, avatar }: { post: Post; avatar: string | null }) {
  const { displayName } = post.author;
  const round = { width: 68, height: 68, borderRadius: 999 };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      {avatar ? (
        <img src={avatar} alt="" width={68} height={68} style={{ ...round, objectFit: "cover" }} />
      ) : (
        <span
          style={{
            ...round,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: ogColors.wall,
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          {displayName.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.25 }}>{excerpt(displayName, 32)}</span>
        <span style={{ fontSize: 24, lineHeight: 1.3, opacity: 0.75 }}>{kindInfo(post.kind).label}</span>
      </div>
    </div>
  );
}

const statement = {
  fontFamily: "Bricolage Grotesque",
  fontWeight: 700,
  lineHeight: 1.06,
  letterSpacing: "-0.03em",
} as const;

/** The spark's words, in the face its object is set in. */
function Words({ post: { kind, body }, width }: { post: Post; width: number }) {
  const { title, text } = splitSpark(kind, body);
  const narrow = width < TEXT_ALONE;
  // A set width: the renderer sizes a growing flex item by its narrowest wrap.
  const column = { display: "flex", flexDirection: "column", width } as const;

  if (kind === "haiku") {
    return (
      <div style={{ ...column, fontFamily: "Newsreader", fontSize: narrow ? 42 : 62, lineHeight: 1.5 }}>
        {haikuLines(body)
          .slice(0, 3)
          .map((line, index) => (
            <span key={index} style={{ paddingLeft: index === 1 ? 48 : 0 }}>
              {excerpt(line, 40)}
            </span>
          ))}
      </div>
    );
  }

  if (kind === "quote" || kind === "aphorism" || kind === "joke") {
    const words = excerpt(text, narrow ? 100 : 140);
    return (
      <div style={column}>
        <span style={{ ...statement, fontSize: narrow ? 52 : 76 }}>{kind === "quote" ? `“${words}”` : words}</span>
        {kind === "joke" && <span style={{ marginTop: 28, fontSize: 28 }}>Turn it over</span>}
      </div>
    );
  }

  if (!title) {
    return (
      <div style={column}>
        <span style={{ fontSize: narrow ? 44 : 60, lineHeight: 1.18, letterSpacing: "-0.022em" }}>
          {excerpt(text, narrow ? 130 : 170)}
        </span>
      </div>
    );
  }

  const named =
    kind === "bookPlot"
      ? { fontFamily: "Newsreader", fontWeight: 500, lineHeight: 1.04, letterSpacing: "-0.02em" }
      : kind === "movieScript"
        ? { ...statement, lineHeight: 0.94, textTransform: "uppercase" as const }
        : statement;
  return (
    <div style={column}>
      <span style={{ ...named, fontSize: narrow ? 68 : 92 }}>{excerpt(title, 48)}</span>
      <span style={{ marginTop: 26, fontSize: 28, lineHeight: 1.42 }}>{excerpt(text, narrow ? 130 : 190)}</span>
    </div>
  );
}
