import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Covers and chapter pages are plain <img> sources so that any image host in
  // data/catalog.json works without a Next image-loader config.
  images: { unoptimized: true },
};

export default nextConfig;
