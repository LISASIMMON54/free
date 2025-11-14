const fs = require('fs');
const path = require('path');
const db = require('./db');
require('dotenv').config();

async function runMigrations() {
  const migrationsPath = path.join(__dirname, '..', 'migrations', 'init.sql');
  const sql = fs.readFileSync(migrationsPath, 'utf8');
  console.log('Running migrations from', migrationsPath);
  try {
    // Split on semicolon to avoid single giant query on some drivers. Keep simple.
    // Note: the file is small; this is acceptable for prototype.
    const statements = sql
      .split(/;\s*\n/)
      .map(s => s.trim())
      .filter(Boolean);
    for (const stmt of statements) {
      console.log('Executing statement...');
      await db.query(stmt);
    }
    console.log('Migrations applied successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message || err);
    process.exit(1);
  }
}

runMigrations();
