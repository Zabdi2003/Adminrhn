import 'dotenv/config';
import app from './app.js';
import { pool } from './config/db.js';
import { cerrarVencidasTodas } from './services/sesiones.service.js';

const PORT = process.env.PORT || 3000;

try {
  await pool.query('SELECT 1');
  console.log('✅ Conectado a PostgreSQL');
  app.listen(PORT, () => {
    console.log(`🚀 API corriendo en http://localhost:${PORT}`);
  });
  // Limpieza de sesiones vencidas cada minuto
  setInterval(() => cerrarVencidasTodas().catch((e) => console.error('Limpieza de sesiones:', e.message)), 60 * 1000);
} catch (error) {
  console.error('❌ No se pudo conectar a PostgreSQL:', error.message);
  process.exit(1);
}
