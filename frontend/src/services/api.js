// Cliente pequeño para la API de Express (Vite redirige /api al puerto 3000)
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Error ${res.status}`);
    error.errores = data.errores;
    throw error;
  }
  return data;
}

const qs = (params) => {
  const limpio = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const s = new URLSearchParams(limpio).toString();
  return s ? `?${s}` : '';
};

export const api = {
  empresas: () => request('/empresas'),
  sucursales: (id_empresa) => request(`/sucursales${qs({ id_empresa })}`),
  puestos: (id_empresa) => request(`/puestos${qs({ id_empresa })}`),
  empleados: (filtros = {}) => request(`/empleados${qs(filtros)}`),
  empleado: (id) => request(`/empleados/${id}`),
  crearEmpleado: (datos) => request('/empleados', { method: 'POST', body: JSON.stringify(datos) }),
};
