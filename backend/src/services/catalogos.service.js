import { pool } from '../config/db.js';

export async function listarEmpresas() {
  const { rows } = await pool.query(`
    SELECT e.*,
           (SELECT COUNT(*) FROM empleados em WHERE em.id_empresa = e.id_empresa)::int AS total_empleados
    FROM empresas e
    ORDER BY e.nombre_comercial`);
  return rows;
}

export async function crearEmpresa({ rfc, razon_social, nombre_comercial }) {
  const { rows } = await pool.query(
    `INSERT INTO empresas (rfc, razon_social, nombre_comercial)
     VALUES (UPPER($1), $2, $3) RETURNING *`,
    [rfc, razon_social, nombre_comercial]);
  return rows[0];
}

export async function listarSucursales(idEmpresa) {
  const { rows } = await pool.query(
    `SELECT * FROM sucursales WHERE ($1::int IS NULL OR id_empresa = $1) ORDER BY nombre`,
    [idEmpresa ?? null]);
  return rows;
}

export async function listarDepartamentos(idEmpresa) {
  const { rows } = await pool.query(
    `SELECT * FROM departamentos WHERE ($1::int IS NULL OR id_empresa = $1) ORDER BY nombre`,
    [idEmpresa ?? null]);
  return rows;
}

// Los puestos no tienen id_empresa: se filtran a través del departamento
export async function listarPuestos(idEmpresa) {
  const { rows } = await pool.query(
    `SELECT p.*, d.nombre AS departamento, d.id_empresa
     FROM puestos p JOIN departamentos d ON d.id_departamento = p.id_departamento
     WHERE ($1::int IS NULL OR d.id_empresa = $1)
     ORDER BY d.nombre, p.titulo_puesto`,
    [idEmpresa ?? null]);
  return rows;
}
