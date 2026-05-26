import { defineConfig } from "drizzle-kit";
import path from "path";
import "dotenv/config";

const databaseUrl = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/postgres";

export default defineConfig({
  schema: "./src/schema/index.ts",
  driver: "pg",
  dbCredentials: {
    connectionString: databaseUrl,
  },
});
