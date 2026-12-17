import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // GitHub Pages publishes this project under /Noxyra/.
  output: "export",
  basePath: "/Noxyra",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
