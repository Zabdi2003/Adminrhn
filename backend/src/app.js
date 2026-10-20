import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.routes.js';
import catalogosRoutes from './routes/catalogos.routes.js';
import empleadosRoutes from './routes/empleados.routes.js';

const app = express();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api', catalogosRoutes);
app.use('/api/empleados', empleadosRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Traduce errores de PostgreSQL a mensajes entendibles
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });

  switch (err.code) {
    case '23505': { // UNIQUE
      const campo = err.detail?.match(/\((.+?)\)=/)?.[1] ?? 'dato';
      return res.status(409).json({ error: `Ya existe un registro con ese ${campo}` });
    }
    case '23503': // FOREIGN KEY
      return res.status(400).json({ error: 'Hace referencia a un registro que no existe' });
    case '23514': // CHECK
      return res.status(400).json({ error: 'Algún valor no cumple las reglas de la base de datos' });
    case '22P02': // tipo inválido
      return res.status(400).json({ error: 'Formato de dato inválido' });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

export default app;
