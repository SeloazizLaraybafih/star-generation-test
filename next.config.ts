import type { NextConfig } from "next";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

// `next dev` always sets NODE_ENV to "development" and `next build` sets it to
// "production". Unlike a user-supplied env var, Next guarantees this is set, so
// branching on it here cannot silently produce an empty allow-list.
const isDev = process.env.NODE_ENV === "development";

// The local Supabase stack serves storage from 127.0.0.1:54321. These hosts are
// meaningless (and would be a liability) in a deployed build, so they are only
// added in development.
const localSupabasePatterns: RemotePattern[] = [
  { protocol: "http", hostname: "127.0.0.1", port: "54321", pathname: "/storage/v1/object/public/**" },
  { protocol: "http", hostname: "localhost", port: "54321", pathname: "/storage/v1/object/public/**" },
];

const nextConfig: NextConfig = {
  // Class cover images are served from Supabase Storage, so next/image needs the
  // storage host on its allow-list. Listed explicitly rather than derived from
  // NEXT_PUBLIC_SUPABASE_URL, so a missing env var can never make this fall back
  // to "no hosts allowed" — which fails silently, as a broken image.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(isDev ? localSupabasePatterns : []),
    ],
    // Next 16 refuses to optimise images whose hostname resolves to a private IP,
    // to prevent the optimiser being used for SSRF against an internal network.
    // Local Supabase is on 127.0.0.1, so development needs an explicit opt-in.
    // This stays false in a production build, where the storage host is public.
    dangerouslyAllowLocalIP: isDev,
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
