import { Router } from 'express';
import * as c from '../controllers/catalogos.controller.js';

const router = Router();

router.get('/empresas', c.empresas);
router.post('/empresas', c.crearEmpresa);
router.get('/sucursales', c.sucursales);
router.get('/departamentos', c.departamentos);
router.get('/puestos', c.puestos);

export default router;
