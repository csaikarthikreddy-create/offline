import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // One Shots travel as data-urls in server action bodies; give them headroom.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // instrumentation.ts is bundled by the edge compiler too, even though its
  // NEXT_RUNTIME guard means it never RUNS there. The guard doesn't stop
  // webpack from resolving node builtins pulled in via services.ts — stub
  // them to empty modules so the edge pass compiles instead of 500ing dev.
  webpack: (config, { nextRuntime }) => {
    if (nextRuntime === "edge") {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        crypto: false,
        fs: false,
        "fs/promises": false,
        path: false,
      };
    }
    return config;
  },
};

export default nextConfig;
