import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    // Screens already visited are reused from the client cache for 5 minutes,
    // so moving between tabs is instant. Saving anything (revalidatePath in
    // the server actions) clears it, so your own changes show up right away.
    staleTimes: { dynamic: 300, static: 300 },
    serverActions: {
      // Youth photos are uploaded through a Server Action.
      bodySizeLimit: "6mb",
    },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
