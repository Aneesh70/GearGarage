import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Lets pages call forbidden() and render app/forbidden.tsx (the 403 page).
    authInterrupts: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
