// Cliente de la API de Express (Vite redirige /api al puerto 3000)
const CLAVE = 'nomina_sesion';

export const sesion = {
  leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; }
  },
  guardar(datos) {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* modo privado */ }
  },
  borrar() {
    try { localStorage.removeItem(CLAVE); } catch { /* modo privado */ }
  },
};

let alExpirar = () => {};
export const onSesionExpirada = (fn) => { alExpirar = fn; };

// Momento de la última petición al servidor: el servidor cuenta la inactividad desde ahí
let ultimaActividad = Date.now();
export const getUltimaActividad = () => ultimaActividad;

async function request(path, { body, method = 'GET', archivo } = {}) {
  const token = sesion.leer()?.token;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (archivo) {
    payload = new FormData();
    payload.append('documento', archivo);
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  if (res.ok && token) ultimaActividad = Date.now();
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) alExpirar(data.error);
  if (!res.ok) {
    const error = new Error(data.error || `Error ${res.status}`);
    error.errores = data.errores;
    error.status = res.status;
    throw error;
  }
  return data;
}

const qs = (params = {}) => {
  const limpio = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const s = new URLSearchParams(limpio).toString();
  return s ? `?${s}` : '';
};

const post = (path, body) => request(path, { method: 'POST', body });
const patch = (path, body) => request(path, { method: 'PATCH', body });

export const api = {
  login: (correo, password) => post('/auth/login', { correo, password }),
  me: () => request('/auth/me'),
  logout: () => post('/auth/logout'),

  adminUsuarios: () => request('/admin/usuarios'),
  activarUsuario: (id, activo) => patch(`/admin/usuarios/${id}`, { activo }),
  historialSesiones: () => request('/admin/sesiones'),
  cerrarSesionDe: (idSesion) => request(`/admin/sesiones/${idSesion}`, { method: 'DELETE' }),
  panel: () => request('/panel'),

  empresas: () => request('/empresas'),
  crearEmpresa: (d) => post('/empresas', d),
  sucursales: (id_empresa) => request(`/sucursales${qs({ id_empresa })}`),
  crearSucursal: (d) => post('/sucursales', d),
  departamentos: (id_empresa) => request(`/departamentos${qs({ id_empresa })}`),
  crearDepartamento: (d) => post('/departamentos', d),
  puestos: (id_empresa) => request(`/puestos${qs({ id_empresa })}`),
  crearPuesto: (d) => post('/puestos', d),
  conceptos: () => request('/conceptos'),
  crearConcepto: (d) => post('/conceptos', d),

  empleados: (filtros) => request(`/empleados${qs(filtros)}`),
  empleado: (id) => request(`/empleados/${id}`),
  crearEmpleado: (d) => post('/empleados', d),
  extraerDocumento: (archivo) => request('/ia/extraer-documento', { method: 'POST', archivo }),

  asistencias: (filtros) => request(`/asistencias${qs(filtros)}`),
  resumenAsistencias: (filtros) => request(`/asistencias/resumen${qs(filtros)}`),
  guardarAsistencia: (d) => post('/asistencias', d),

  permisos: (filtros) => request(`/permisos${qs(filtros)}`),
  saldoVacaciones: (id) => request(`/permisos/saldo/${id}`),
  crearPermiso: (d) => post('/permisos', d),
  resolverPermiso: (id, estado_aprobacion) => patch(`/permisos/${id}`, { estado_aprobacion }),

  nominas: (filtros) => request(`/nominas${qs(filtros)}`),
  nomina: (id) => request(`/nominas/${id}`),
  crearNomina: (d) => post('/nominas', d),
  guardarLinea: (id, d) => post(`/nominas/${id}/detalles`, d),
  borrarLinea: (id, idDetalle) => request(`/nominas/${id}/detalles/${idDetalle}`, { method: 'DELETE' }),
  generarSueldos: (id) => post(`/nominas/${id}/generar-sueldos`),
  auditarNomina: (id) => post(`/nominas/${id}/auditar`),
  estatusNomina: (id, estatus) => patch(`/nominas/${id}/estatus`, { estatus }),

  alertas: (filtros) => request(`/alertas${qs(filtros)}`),
  revisarAlerta: (id, revisada) => patch(`/alertas/${id}`, { revisada }),
};
