import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { firmarToken, requireAuth } from '../middlewares/auth.js';
import * as sesiones from '../services/sesiones.service.js';

const router = Router();

const infoSesion = (s) => ({
  id_sesion: s.id_sesion,
  inactividad_min: sesiones.config().inactividadMin,
  expira_en: s.expira_en,
});

router.post('/login', async (req, res, next) => {
  try {
    const { correo, password } = req.body;
    const { rows } = await pool.query(`
      SELECT u.*, e.nombres, e.primer_apellido
      FROM usuarios u LEFT JOIN empleados e ON e.id_empleado = u.id_empleado
      WHERE LOWER(u.correo) = LOWER($1)`, [correo ?? '']);
    const u = rows[0];
const hashGuardado = u?.password_hash || u?.password || u?.contrasena || '';
const claveValida = hashGuardado.startsWith('$2')
  ? await bcrypt.compare(password ?? '', hashGuardado)
  : (password ?? '') === hashGuardado;
if (!u || !claveValida) {
  return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
}
    if (!u.activo) return res.status(403).json({ error: 'Esta cuenta está desactivada. Contacta al administrador.' });

    const { sesion, reemplazo } = await sesiones.abrir(u.id_usuario, {
      ip: req.ip?.replace('::ffff:', ''),
      navegador: req.headers['user-agent'],
    });

    const usuario = {
      id_usuario: u.id_usuario,
      correo: u.correo,
      rol: u.rol,
      id_empleado: u.id_empleado,
      nombre: u.nombres ? `${u.nombres} ${u.primer_apellido}` : 'Despacho',
    };
    res.json({
      token: firmarToken(usuario, sesion),
      usuario,
      sesion: infoSesion(sesion),
      aviso: reemplazo ? 'Se cerró tu sesión anterior en otro navegador o dispositivo.' : null,
    });
  } catch (e) {
    if (e.codigo) return res.status(e.status).json({ error: e.message, codigo: e.codigo });
    next(e);
  }
});

router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    await sesiones.cerrar(req.user.sid, 'LOGOUT');
    res.status(204).end();
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id_empresa, nombre_comercial FROM empresas
       WHERE ($1::int[] IS NULL OR id_empresa = ANY($1)) ORDER BY nombre_comercial`,
      [req.user.empresas]);
    const { rows: [s] } = await pool.query('SELECT * FROM sesiones WHERE id_sesion = $1', [req.user.sid]);
    res.json({ ...req.user, empresas_detalle: rows, sesion: infoSesion(s) });
  } catch (e) { next(e); }
});

export default router;
