import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async rewrites() {
    return [
      {
        source: "/api/render-proxy/:path*",
        destination: "http://34.87.147.12:3001/:path*",
      },
    ];
  },
};

export default nextConfig;
