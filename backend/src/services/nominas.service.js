import { pool } from '../config/db.js';

export async function listar({ id_empresa }, alcance) {
  const { rows } = await pool.query(`
    SELECT n.*, em.nombre_comercial AS empresa,
           COUNT(DISTINCT d.id_empleado)::int AS empleados,
           COALESCE(SUM(d.monto) FILTER (WHERE c.tipo = 'PERCEPCION'), 0) AS percepciones,
           COALESCE(SUM(d.monto) FILTER (WHERE c.tipo = 'DEDUCCION'), 0)  AS deducciones,
           (SELECT COUNT(*) FROM alertas_ia a WHERE a.id_nomina = n.id_nomina AND NOT a.revisada)::int AS alertas_pendientes
    FROM nominas_cabecera n
    JOIN empresas em ON em.id_empresa = n.id_empresa
    LEFT JOIN nominas_detalles d ON d.id_nomina = n.id_nomina
    LEFT JOIN conceptos_nomina c ON c.id_concepto = d.id_concepto
    WHERE ($1::int IS NULL OR n.id_empresa = $1) AND ($2::int[] IS NULL OR n.id_empresa = ANY($2))
    GROUP BY n.id_nomina, em.nombre_comercial
    ORDER BY n.fecha_inicio DESC, em.nombre_comercial`, [id_empresa || null, alcance]);
  return rows.map((r) => ({ ...r, neto: r.percepciones - r.deducciones }));
}

export async function cabecera(id) {
  const { rows } = await pool.query(`
    SELECT n.*, em.nombre_comercial AS empresa FROM nominas_cabecera n
    JOIN empresas em ON em.id_empresa = n.id_empresa WHERE n.id_nomina = $1`, [id]);
  return rows[0] ?? null;
}

export async function detalle(id) {
  const n = await cabecera(id);
  if (!n) return null;
  const { rows: lineas } = await pool.query(`
    SELECT d.id_detalle, d.id_empleado, d.monto, c.id_concepto, c.codigo, c.nombre AS concepto, c.tipo,
           e.numero_empleado, e.nombres, e.primer_apellido, e.segundo_apellido, p.titulo_puesto AS puesto
    FROM nominas_detalles d
    JOIN conceptos_nomina c ON c.id_concepto = d.id_concepto
    JOIN empleados e ON e.id_empleado = d.id_empleado
    JOIN puestos p ON p.id_puesto = e.id_puesto
    WHERE d.id_nomina = $1
    ORDER BY e.numero_empleado, c.tipo DESC, c.codigo`, [id]);

  // Agrupar renglones por empleado y calcular el neto
  const porEmpleado = new Map();
  for (const l of lineas) {
    if (!porEmpleado.has(l.id_empleado)) {
      porEmpleado.set(l.id_empleado, {
        id_empleado: l.id_empleado, numero_empleado: l.numero_empleado, puesto: l.puesto,
        nombre: [l.nombres, l.primer_apellido, l.segundo_apellido].filter(Boolean).join(' '),
        conceptos: [], percepciones: 0, deducciones: 0,
      });
    }
    const r = porEmpleado.get(l.id_empleado);
    r.conceptos.push({ id_detalle: l.id_detalle, id_concepto: l.id_concepto, codigo: l.codigo, concepto: l.concepto, tipo: l.tipo, monto: l.monto });
    if (l.tipo === 'PERCEPCION') r.percepciones += l.monto; else r.deducciones += l.monto;
  }
  const recibos = [...porEmpleado.values()].map((r) => ({ ...r, neto: r.percepciones - r.deducciones }));

  const { rows: alertas } = await pool.query(`
    SELECT a.*, e.nombres, e.primer_apellido FROM alertas_ia a
    LEFT JOIN empleados e ON e.id_empleado = a.id_empleado
    WHERE a.id_nomina = $1
    ORDER BY a.revisada, CASE a.severidad WHEN 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 ELSE 3 END, a.id_alerta`, [id]);

  const totales = recibos.reduce((t, r) => ({
    percepciones: t.percepciones + r.percepciones, deducciones: t.deducciones + r.deducciones, neto: t.neto + r.neto,
  }), { percepciones: 0, deducciones: 0, neto: 0 });

  return { ...n, recibos, alertas, totales };
}

export async function crear(d) {
  const { rows } = await pool.query(`
    INSERT INTO nominas_cabecera (id_empresa, periodo_nombre, tipo_periodo, fecha_inicio, fecha_fin, fecha_pago)
    VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [d.id_empresa, d.periodo_nombre, d.tipo_periodo, d.fecha_inicio, d.fecha_fin, d.fecha_pago]);
  return rows[0];
}

export async function guardarLinea(idNomina, { id_empleado, id_concepto, monto }) {
  const { rows } = await pool.query(`
    INSERT INTO nominas_detalles (id_nomina, id_empleado, id_concepto, monto) VALUES ($1, $2, $3, $4)
    ON CONFLICT (id_nomina, id_empleado, id_concepto) DO UPDATE SET monto = EXCLUDED.monto
    RETURNING *`, [idNomina, id_empleado, id_concepto, monto]);
  return rows[0];
}

export async function borrarLinea(idNomina, idDetalle) {
  const { rowCount } = await pool.query('DELETE FROM nominas_detalles WHERE id_nomina = $1 AND id_detalle = $2', [idNomina, idDetalle]);
  return rowCount;
}

// Sueldo base = salario diario × días del periodo − faltas
export async function generarSueldos(n) {
  const { rowCount } = await pool.query(`
    INSERT INTO nominas_detalles (id_nomina, id_empleado, id_concepto, monto)
    SELECT $1, e.id_empleado, (SELECT id_concepto FROM conceptos_nomina WHERE codigo = 'P001'),
           ROUND(c.salario_diario * (($4::date - $3::date + 1) - COALESCE(f.faltas, 0)), 2)
    FROM empleados e
    JOIN v_contrato_actual c ON c.id_empleado = e.id_empleado
    LEFT JOIN LATERAL (SELECT COUNT(*) AS faltas FROM asistencias a
                       WHERE a.id_empleado = e.id_empleado AND a.estatus = 'FALTA'
                         AND a.fecha BETWEEN $3 AND $4) f ON TRUE
    WHERE e.id_empresa = $2 AND e.estatus = 'ACTIVO' AND e.fecha_ingreso <= $4
    ON CONFLICT (id_nomina, id_empleado, id_concepto) DO UPDATE SET monto = EXCLUDED.monto`,
    [n.id_nomina, n.id_empresa, n.fecha_inicio, n.fecha_fin]);
  return rowCount;
}

export async function cambiarEstatus(id, estatus) {
  const { rows } = await pool.query(
    'UPDATE nominas_cabecera SET estatus = $2 WHERE id_nomina = $1 RETURNING *', [id, estatus]);
  return rows[0];
}

export async function alertasAltasPendientes(id) {
  const { rows } = await pool.query(
    "SELECT COUNT(*)::int AS n FROM alertas_ia WHERE id_nomina = $1 AND severidad = 'ALTA' AND NOT revisada", [id]);
  return rows[0].n;
}
