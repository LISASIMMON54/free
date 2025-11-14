const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Missing DATABASE_URL in environment');
}

const pool = new Pool({ connectionString });

async function query(text, params) {
  return pool.query(text, params);
}

module.exports = { query, pool };
