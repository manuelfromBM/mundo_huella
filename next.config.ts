import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Fotos subidas desde el panel, servidas por src/app/uploads/[file]/route.ts
    localPatterns: [{ pathname: "/uploads/**", search: "" }],
  },
  experimental: {
    serverActions: {
      // Fotos de producto hasta 4 MB + margen del multipart.
      bodySizeLimit: "5mb",
    },
  },
};

export default nextConfig;
