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
    // Fotos subidas desde el panel, alojadas en Cloudinary.
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" }],
  },
  experimental: {
    serverActions: {
      // Fotos de producto hasta 4 MB + margen del multipart.
      bodySizeLimit: "5mb",
    },
  },
};

export default nextConfig;
