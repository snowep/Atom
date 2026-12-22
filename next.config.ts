import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep the development badge clear of the fixed mobile navigation; Next still surfaces errors.
  devIndicators: false,
  serverExternalPackages: ["better-sqlite3"],
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;