import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OFFLINE",
    short_name: "OFFLINE",
    description: "the invite link that puts phones down",
    start_url: "/",
    display: "standalone",
    // match the paper token so the install splash isn't a stranger's white
    background_color: "#faf8f2",
    theme_color: "#faf8f2",
    icons: [
      { src: "/favicon.gif", sizes: "32x32", type: "image/gif" },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
