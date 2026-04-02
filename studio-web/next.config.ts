import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async rewrites() {
    return [
      {
        source: "/api/render-proxy/:path*",
        destination: "http://136.110.57.246:3001/:path*",
      },
    ];
  },
};

export default nextConfig;
