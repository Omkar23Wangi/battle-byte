const fs = require("fs");
const path = require("path");

let databaseUrl = "";
try {
  const envPath = path.join(__dirname, ".env.local");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    const match = envContent.match(/^DATABASE_URL=(.+)$/m);
    if (match) {
      databaseUrl = match[1].trim();
      // Remove quotes if present
      if (databaseUrl.startsWith('"') && databaseUrl.endsWith('"')) {
        databaseUrl = databaseUrl.slice(1, -1);
      }
      if (databaseUrl.startsWith("'") && databaseUrl.endsWith("'")) {
        databaseUrl = databaseUrl.slice(1, -1);
      }
    }
  }
} catch (e) {
  console.error("Error reading .env.local:", e);
}

module.exports = {
  schema: "./drizzle/schema.js",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl || process.env.DATABASE_URL,
  },
};
