import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the floating Next.js "N" dev badge so it never overlaps the sidebar
  devIndicators: false,
  // Allow Next.js to load images from any external domain
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;
