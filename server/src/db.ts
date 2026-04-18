import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import path from "node:path";
import fs from "node:fs";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "playground.db");
export const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    secret TEXT
  );
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
  );
`);

const insItem = db.prepare(
  "INSERT INTO items (name, secret) VALUES (@name, @secret)"
);

const count = db.prepare("SELECT COUNT(*) AS c FROM items").get() as { c: number };
if (count.c === 0) {
  insItem.run({ name: "Widget A", secret: "internal-sku-001" });
  insItem.run({ name: "Widget B", secret: "internal-sku-002" });
}

/** İsim üzerinden idempotent: eski veritabanlarına eksik satırları ekler. */
function ensureItem(name: string, secret: string) {
  const row = db.prepare("SELECT id FROM items WHERE name = ?").get(name) as
    | { id: number }
    | undefined;
  if (!row) insItem.run({ name, secret });
}

function ensureUser(username: string, plainPassword: string, role: string) {
  const row = db.prepare("SELECT id FROM users WHERE username = ?").get(username) as
    | { id: number }
    | undefined;
  if (!row) {
    const hash = bcrypt.hashSync(plainPassword, 10);
    db.prepare(
      "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)"
    ).run(username, hash, role);
  }
}

const extraItems: Array<{ name: string; secret: string }> = [
  { name: "Widget C", secret: "internal-sku-003" },
  { name: "Widget D", secret: "partner-api-key-demo" },
  { name: "Archived SKU", secret: "legacy-warehouse-token" },
  { name: "Promo bundle", secret: "campaign-2026-internal" },
];

for (const row of extraItems) {
  ensureItem(row.name, row.secret);
}

const userCount = db.prepare("SELECT COUNT(*) AS c FROM users").get() as {
  c: number;
};
const demoPassword = "CorrectHorseBattery!";
if (userCount.c === 0) {
  const hash = bcrypt.hashSync(demoPassword, 10);
  db.prepare(
    "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)"
  ).run("alice", hash, "user");
  db.prepare(
    "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)"
  ).run("admin", hash, "admin");
}

ensureUser("bob", demoPassword, "user");
ensureUser("demo", "LabDemo2026!", "user");
