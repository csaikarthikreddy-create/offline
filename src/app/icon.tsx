import { ImageResponse } from "next/og";
import { LogoMarkIcon } from "@/lib/logo-mark-icon";

/** The chrome-tab favicon — the logo's struck signal bars, for real. */
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#fafafa",
          borderRadius: 6,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LogoMarkIcon scale={1.1} />
      </div>
    ),
    { ...size },
  );
}
