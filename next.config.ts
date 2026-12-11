import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Seed photos are read with fs on the server (render pipeline, simulator), so ship them with the API functions.
  outputFileTracingIncludes: {
    "/api/**": ["./public/garments/**", "./public/shoppers/**"],
  },
  turbopack: {
    root: __dirname, // a stray lockfile higher up would otherwise trigger a root-detection warning
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
