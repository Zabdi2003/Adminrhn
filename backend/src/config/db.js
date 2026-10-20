import 'dotenv/config';
import pg from 'pg';

const { Pool, types } = pg;

// Devolver DATE como texto 'YYYY-MM-DD' (evita desfases por zona horaria)
types.setTypeParser(1082, (v) => v);
// Devolver NUMERIC como número
types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});
