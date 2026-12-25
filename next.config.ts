import type { NextConfig } from "next";

// Cache Components is left off for now: almost every route reads the session
// cookie, and the prototype UI is one client tree. Revisit when public, cacheable
// data (the feed) arrives in a later phase.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The dev badge sits over the bottom-left of the UI; keep dev pages looking like prod.
  devIndicators: false,
  turbopack: { root: process.cwd() },
};

export default nextConfig;
