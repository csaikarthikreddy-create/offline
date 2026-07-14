import { ImageResponse } from "next/og";
import { LogoMarkIcon } from "@/lib/logo-mark-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#fafafa",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LogoMarkIcon scale={5} />
      </div>
    ),
    { ...size },
  );
}
