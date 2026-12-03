import { ImageResponse } from "next/og";

import { APP_NAME } from "@/lib/constants";

export const alt = `${APP_NAME}: your final-year project, from idea to submission`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        color: "white",
        background: "linear-gradient(135deg, #0e0e18 30%, #3730a3)",
      }}
    >
      <div style={{ fontSize: 36, color: "#c7d2fe" }}>{APP_NAME}</div>
      <div style={{ fontSize: 76, marginTop: 24, lineHeight: 1.15 }}>
        Your final-year project, from idea to submission
      </div>
    </div>,
    size,
  );
}
