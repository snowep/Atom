import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.ATOM_DB_PATH ?? "./.tmp/atom.db",
  },
  strict: true,
  verbose: true,
});
