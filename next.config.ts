import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["better-sqlite3"],
  outputFileTracingIncludes: {
    "/*": ["./drizzle/**/*", "./node_modules/@next/env/**/*", "./node_modules/@swc/helpers/**/*"],
  },
};

export default nextConfig;
