import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Front-end only: `pnpm build` writes a fully static site to ./out
  output: "export",
  images: { unoptimized: true },
  devIndicators: false, // its badge covers the preloader counter
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
