import type { NextConfig } from "next";

// Class cover images are served from Supabase Storage. Derive the allowed
// image host from the Supabase URL so this works locally and when deployed.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseImageHost = supabaseUrl ? new URL(supabaseUrl) : null;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseImageHost
      ? [
          {
            protocol: supabaseImageHost.protocol.replace(":", "") as "http" | "https",
            hostname: supabaseImageHost.hostname,
            port: supabaseImageHost.port || undefined,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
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
