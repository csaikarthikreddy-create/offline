import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // One Shots travel as data-urls in server action bodies; give them headroom.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
