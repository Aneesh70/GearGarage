import "dotenv/config";
import { defineConfig } from "prisma/config";

// Used by the Prisma CLI (migrate, studio). The app itself connects through lib/db.ts.
// DIRECT_URL must be a non-pooled connection (Supabase port 5432), because migrations
// do not work through a transaction pooler.
//
// process.env is read directly (not env()) so that `prisma generate` still works on a
// machine that has no .env yet; migrate commands fail with a clear connection error then.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? "",
  },
});
