import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../drizzle/schema";

const databaseUrl = process.env.DATABASE_URL;

let db;

if (databaseUrl) {
  const sql = neon(databaseUrl);
  db = drizzle(sql, { schema });
} else {
  const handler = {
    get(target, prop) {
      if (prop === "then") return undefined; 
      return new Proxy(function () {}, handler);
    },
    apply() {
      throw new Error("No database connection configured. Set DATABASE_URL in .env.local");
    },
  };
  db = new Proxy({}, handler);
}

export { db, schema };
