import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OFFLINE",
    short_name: "OFFLINE",
    description: "the invite link that puts phones down",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#0a0a0a",
    icons: [
      { src: "/favicon.gif", sizes: "32x32", type: "image/gif" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
