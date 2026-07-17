import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // One Shots travel as data-urls in server action bodies; give them headroom.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // web-push is Node-only; keep it out of the webpack bundle.
  serverExternalPackages: ["web-push"],
  // instrumentation.ts is bundled by the edge compiler too, even though its
  // NEXT_RUNTIME guard means it never RUNS there. The guard doesn't stop
  // webpack from resolving node builtins pulled in via services.ts — stub
  // them to empty modules so the edge pass compiles instead of 500ing dev.
  webpack: (config, { nextRuntime }) => {
    if (nextRuntime === "edge") {
      const nodeStubs = [
        "assert",
        "buffer",
        "child_process",
        "cluster",
        "crypto",
        "dgram",
        "dns",
        "domain",
        "events",
        "fs",
        "fs/promises",
        "http",
        "https",
        "net",
        "os",
        "path",
        "punycode",
        "querystring",
        "readline",
        "stream",
        "string_decoder",
        "sys",
        "timers",
        "tls",
        "tty",
        "url",
        "util",
        "vm",
        "zlib",
        "worker_threads",
      ];
      config.resolve.fallback = {
        ...config.resolve.fallback,
        ...Object.fromEntries(nodeStubs.map((m) => [m, false])),
      };
    }
    return config;
  },
};

export default nextConfig;
