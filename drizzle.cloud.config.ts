import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/cloud-db/schema.ts",
  out: "./drizzle-cloud",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.AUTH_DRIZZLE_URL ?? "postgres://localhost:5432/jianghu_cloud",
  },
});
