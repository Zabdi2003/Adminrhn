import { Router } from 'express';
import { pool } from '../config/db.js';
import { alcance, exigirEmpresa, permitir, STAFF, NOMINA } from '../middlewares/auth.js';
import { h, errorHttp } from '../utils.js';

const router = Router();

router.get('/', permitir(...STAFF), h(async (req, res) => {
  const { revisada, id_empresa } = req.query;
  const { rows } = await pool.query(`
    SELECT a.*, em.nombre_comercial AS empresa, n.periodo_nombre, e.nombres, e.primer_apellido
    FROM alertas_ia a
    JOIN empresas em ON em.id_empresa = a.id_empresa
    LEFT JOIN nominas_cabecera n ON n.id_nomina = a.id_nomina
    LEFT JOIN empleados e ON e.id_empleado = a.id_empleado
    WHERE ($1::boolean IS NULL OR a.revisada = $1)
      AND ($2::int IS NULL OR a.id_empresa = $2)
      AND ($3::int[] IS NULL OR a.id_empresa = ANY($3))
    ORDER BY a.revisada, CASE a.severidad WHEN 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 ELSE 3 END, a.fecha_creacion DESC`,
    [revisada === undefined || revisada === '' ? null : revisada === 'true', id_empresa || null, alcance(req)]);
  res.json(rows);
}));

router.patch('/:id', permitir(...NOMINA), h(async (req, res) => {
  const { rows: [a] } = await pool.query('SELECT * FROM alertas_ia WHERE id_alerta = $1', [req.params.id]);
  if (!a) throw errorHttp(404, 'Alerta no encontrada');
  exigirEmpresa(req, a.id_empresa);
  const { rows } = await pool.query(
    'UPDATE alertas_ia SET revisada = $2 WHERE id_alerta = $1 RETURNING *', [a.id_alerta, Boolean(req.body.revisada)]);
  res.json(rows[0]);
}));

export default router;
