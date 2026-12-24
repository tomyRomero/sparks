import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OgFrame, OgLogo, ogColors, ogFonts, ogSize } from "@/lib/og";

export const alt = "Sparks. Share an idea before it’s finished.";
export const size = ogSize;
export const contentType = "image/png";

const shadow = "0 18px 28px -10px rgba(20, 24, 34, 0.4)";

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
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 258,
              height: 394,
              backgroundImage: "linear-gradient(transparent 64%, #04090c 76%)",
            }}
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
              position: "relative",
              width: 220,
              height: 220,
              padding: 20,
              fontFamily: "Bricolage Grotesque",
              fontSize: 25.5,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              color: "#231a00",
            }}
          >
            {/* Ends where the corner is folded, or its shadow would square it off. */}
            <div style={{ position: "absolute", top: 0, left: 0, width: 180, height: 220, boxShadow: shadow }} />
            <svg width={220} height={220} viewBox="0 0 220 220" style={{ position: "absolute", top: 0, left: 0 }}>
              <linearGradient id="fold" gradientUnits="userSpaceOnUse" x1="180" y1="180" x2="200" y2="200">
                <stop stopColor="#dc9c17" />
                <stop offset="1" stopColor="#ffdf86" />
              </linearGradient>
              <path d="M0 0h220v180l-40 40H0z" fill="#ffc93c" />
              <path d="M180 180h40l-40 40z" fill="url(#fold)" />
            </svg>
            I asked the barista for something strong.
            <span
              style={{
                position: "absolute",
                bottom: 16,
                left: 20,
                fontFamily: "Instrument Sans",
                fontSize: 13,
                letterSpacing: 0,
              }}
            >
              Turn it over
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              position: "relative",
              width: 220,
              height: 203,
              padding: "0 11px 29px 14px",
              fontFamily: "Newsreader",
              fontSize: 13,
              lineHeight: 1.88,
              color: "#17213a",
              backgroundImage: "linear-gradient(#f08a5b, #f9cfa4 27%, #fbfbf8 48%)",
              boxShadow: shadow,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 41,
                left: 43,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: "#fff4d6",
              }}
            />
            <span>Script pages scattered</span>
            <span style={{ paddingLeft: 13 }}>the lighthouse scene rewritten</span>
            <span>for the seventh time</span>
          </div>
        </div>
      </div>
    </OgFrame>,
    { ...size, fonts: await ogFonts() },
  );
}
