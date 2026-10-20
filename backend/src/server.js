import 'dotenv/config';
import app from './app.js';
import { pool } from './config/db.js';

const PORT = process.env.PORT || 3000;

try {
  await pool.query('SELECT 1');
  console.log('✅ Conectado a PostgreSQL');
  app.listen(PORT, () => {
    console.log(`🚀 API corriendo en http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('❌ No se pudo conectar a PostgreSQL:', error.message);
  process.exit(1);
}
