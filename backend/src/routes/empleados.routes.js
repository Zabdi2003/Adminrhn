import { Router } from 'express';
import * as c from '../controllers/empleados.controller.js';

const router = Router();

router.get('/', c.listar);
router.get('/:id', c.obtener);
router.post('/', c.crear);

export default router;
