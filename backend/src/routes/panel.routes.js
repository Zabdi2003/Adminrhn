import { Router } from 'express';
import { pool } from '../config/db.js';
import { alcance, permitir, STAFF } from '../middlewares/auth.js';
import { iaDisponible } from '../ia/cliente.js';
import { h } from '../utils.js';
import { pendientesPor } from '../services/alertas.service.js';

const router = Router();

// Resumen por empresa cliente para el panel del despacho
router.get('/', permitir(...STAFF), h(async (req, res) => {
const { rows } = await pool.query(`
  SELECT em.id_empresa, em.nombre_comercial, em.rfc,
    (SELECT COUNT(*) FROM empleados e WHERE e.id_empresa = em.id_empresa AND e.estatus = 'ACTIVO')::int AS empleados_activos,
    (SELECT COUNT(*) FROM empleados e JOIN v_contrato_actual c ON c.id_empleado = e.id_empleado
      WHERE e.id_empresa = em.id_empresa AND e.estatus = 'ACTIVO' AND c.vencido)::int AS contratos_vencidos,
    (SELECT COUNT(*) FROM solicitudes_permisos s JOIN empleados e ON e.id_empleado = s.id_empleado
      WHERE e.id_empresa = em.id_empresa AND s.estado_aprobacion = 'PENDIENTE')::int AS permisos_pendientes,
    0::int AS alertas_pendientes,
    (SELECT COUNT(*) FROM asistencias a JOIN empleados e ON e.id_empleado = a.id_empleado
      WHERE e.id_empresa = em.id_empresa AND a.estatus IN ('FALTA', 'RETARDO')
        AND a.fecha >= CURRENT_DATE - 30)::int AS incidencias_30d,
    (SELECT row_to_json(x) FROM (SELECT id_nomina, periodo_nombre, estatus, fecha_pago FROM nominas_cabecera n
      WHERE n.id_empresa = em.id_empresa AND n.estatus <> 'CANCELADA'
      ORDER BY n.fecha_inicio DESC LIMIT 1) x) AS ultima_nomina
  FROM empresas em
  WHERE em.activo AND ($1::int[] IS NULL OR em.id_empresa = ANY($1))
  ORDER BY em.nombre_comercial`, [alcance(req)]);
  const alertas = await pendientesPor('id_empresa', rows.map((r) => r.id_empresa));
  for (const r of rows) r.alertas_pendientes = alertas.get(r.id_empresa) ?? 0;
  res.json({ empresas: rows, ia_configurada: iaDisponible() });
}));

export default router;
