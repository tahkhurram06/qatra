import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      // The offline worker must be checked for updates every time.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
