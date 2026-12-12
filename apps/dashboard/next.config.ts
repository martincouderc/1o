import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@1o/company"],
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
