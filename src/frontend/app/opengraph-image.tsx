import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OgFrame, OgLogo, ogColors, ogFonts, ogSize } from "@/lib/og";

export const alt = "Sparks. Share an idea before it’s finished.";
export const size = ogSize;
export const contentType = "image/png";

const shadow = "0 18px 28px -10px rgba(20, 24, 34, 0.4)";

/** The preview for any page without its own: what Sparks is for, beside a few sparks on a wall. */
export default async function Image() {
  const poster = await readFile(join(process.cwd(), "components/auth/last-signal.jpg"), "base64");
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", flexDirection: "column", width: 552, padding: "60px 0 60px 64px" }}>
        <OgLogo size={64} />
        <span style={{ marginTop: 92, fontSize: 72, fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.035em" }}>
          Share an idea before it’s finished.
        </span>
        <span style={{ marginTop: 26, width: 440, fontSize: 28, lineHeight: 1.4, color: ogColors.soft }}>
          A film, a book, a joke, a haiku. Say it in one sentence.
        </span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          width: 584,
          margin: 32,
          borderRadius: 40,
          backgroundImage: "linear-gradient(#f4f5f7, #e4e7ec)",
        }}
      >
        <div
          style={{
            display: "flex",
            position: "relative",
            width: 272,
            height: 408,
            border: "7px solid #f6efe3",
            boxShadow: shadow,
          }}
        >
          <img
            src={`data:image/jpeg;base64,${poster}`}
            alt=""
            width={258}
            height={394}
            style={{ objectFit: "cover" }}
          />
          <span
            style={{
              position: "absolute",
              left: 16,
              bottom: 24,
              width: 230,
              fontFamily: "Bricolage Grotesque",
              fontSize: 53,
              fontWeight: 700,
              lineHeight: 0.9,
              letterSpacing: "-0.045em",
              color: "#ffe79c",
            }}
          >
            THE LAST SIGNAL
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              width: 220,
              height: 200,
              padding: "20px 22px",
              fontFamily: "Bricolage Grotesque",
              fontSize: 27,
              fontWeight: 700,
              lineHeight: 1.12,
              color: "#231a00",
              backgroundColor: "#ffc93c",
              boxShadow: shadow,
            }}
          >
            I asked the barista for something strong.
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              width: 220,
              height: 180,
              padding: "0 0 18px 18px",
              fontFamily: "Newsreader",
              fontSize: 17,
              lineHeight: 1.6,
              color: "#17213a",
              backgroundImage: "linear-gradient(#f08a5b, #f9cfa4 32%, #fbfbf8 54%)",
              boxShadow: shadow,
            }}
          >
            <span>Script pages scattered</span>
            <span>the scene rewritten</span>
            <span>for the seventh time</span>
          </div>
        </div>
      </div>
    </OgFrame>,
    { ...size, fonts: await ogFonts() },
  );
}
