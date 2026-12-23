import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A Node server (Railway): pages read their copy from Postgres, edited in /admin.
  images: { unoptimized: true },
  devIndicators: false, // its badge covers the preloader counter
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
