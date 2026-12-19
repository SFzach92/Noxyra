import type { NextConfig } from "next";

// GitHub Pages serves this project from /Noxyra and requires a static export.
// Vercel serves it from the domain root and must keep server routes available.
const isGitHubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  ...(isGitHubPages
    ? {
        output: "export" as const,
        basePath: "/Noxyra",
        trailingSlash: true,
      }
    : {}),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
