import { ImageResponse } from "next/og";
import { OgBolt, ogColors } from "@/lib/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The mark on a phone's home screen, which rounds the corners itself. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: ogColors.blue,
      }}
    >
      <OgBolt size={108} />
    </div>,
    size,
  );
}
