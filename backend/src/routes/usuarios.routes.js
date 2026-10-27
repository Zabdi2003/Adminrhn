import { Router } from 'express';
import * as sesiones from '../services/sesiones.service.js';
import { permitir } from '../middlewares/auth.js';
import { h, errorHttp } from '../utils.js';

// Control de usuarios y sesiones: solo el dueño del despacho
const router = Router();
router.use(permitir('SUPER_ADMIN'));

router.get('/usuarios', h(async (req, res) => {
  res.json({ usuarios: await sesiones.usuariosConSesion(), config: sesiones.config() });
}));

router.patch('/usuarios/:id', h(async (req, res) => {
  if (Number(req.params.id) === req.user.id_usuario) throw errorHttp(400, 'No puedes desactivar tu propia cuenta');
  const r = await sesiones.cambiarActivo(req.params.id, Boolean(req.body.activo));
  if (!r) throw errorHttp(404, 'Usuario no encontrado');
  res.json(r);
}));

router.get('/sesiones', h(async (req, res) => res.json(await sesiones.historial())));

router.delete('/sesiones/:id', h(async (req, res) => {
  if (req.params.id === req.user.sid) throw errorHttp(400, 'Para cerrar tu propia sesión usa "Cerrar sesión"');
  if (!(await sesiones.cerrar(req.params.id, 'ADMIN'))) throw errorHttp(404, 'La sesión ya estaba cerrada');
  res.status(204).end();
}));

export default router;
