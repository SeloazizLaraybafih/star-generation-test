import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents/partialPrefetching are intentionally disabled: this app is
  // almost entirely per-user dynamic (auth + RLS), so standard dynamic SSR is
  // simpler and avoids Suspense-boundary rules around reading cookies.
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
