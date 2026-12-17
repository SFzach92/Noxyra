import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // GitHub Pages publishes this project under /Nolyra/.
  output: "export",
  basePath: "/Nolyra",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
