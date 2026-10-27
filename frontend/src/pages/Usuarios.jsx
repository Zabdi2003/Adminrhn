import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useCarga } from '../hooks.js';
import { useAuth, ROLES } from '../context/AuthContext.jsx';
import Badge from '../components/Badge.jsx';

const MOTIVOS = {
  LOGOUT: ['Cerró sesión', 'muted'],
  INACTIVIDAD: ['Inactividad', 'warn'],
  EXPIRADA: ['Tiempo máximo', 'warn'],
  OTRO_INICIO: ['Inició en otro lugar', 'info'],
  ADMIN: ['Cerrada por admin.', 'danger'],
};

const fechaHora = (iso) => (iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : '—');

const hace = (iso) => {
  if (!iso) return '—';
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  return `hace ${Math.floor(min / 60)} h ${min % 60} min`;
};

// "Mozilla/5.0 (Windows NT 10.0…) Chrome/…" -> "Chrome · Windows"
function navegador(ua = '') {
  const nav = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox'
    : /Safari\//.test(ua) ? 'Safari' : /curl/i.test(ua) ? 'curl' : 'Otro';
  const so = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS'
    : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return [nav, so].filter(Boolean).join(' · ');
}

export default function Usuarios() {
  const { usuario: yo, infoSesion } = useAuth();
  const usuarios = useCarga(() => api.adminUsuarios());
  const historial = useCarga(() => api.historialSesiones());
  const [error, setError] = useState('');

  // Refresca cada 30 s para ver quién sigue conectado
  useEffect(() => {
    const t = setInterval(() => { usuarios.recargar(); historial.recargar(); }, 30000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function hacer(fn) {
    setError('');
    try { await fn(); usuarios.recargar(); historial.recargar(); }
    catch (e) { setError(e.message); }
  }

  const cfg = usuarios.datos?.config;
  const lista = usuarios.datos?.usuarios ?? [];
  const conectados = lista.filter((u) => u.id_sesion).length;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Usuarios y sesiones</h1>
          <p className="sub">Quién está conectado, desde dónde, y control de acceso de cada cuenta</p>
        </div>
      </header>

      {cfg && (
        <section className="stats four">
          <div className="stat"><span>Conectados ahora</span><strong>{conectados} / {lista.length}</strong></div>
          <div className="stat"><span>Cierre por inactividad</span><strong className="small">{cfg.inactividadMin} min</strong></div>
          <div className="stat"><span>Duración máxima</span><strong className="small">{cfg.maxHoras} h</strong></div>
          <div className="stat"><span>Sesiones por usuario</span><strong className="small">1</strong>
            <small className="block">{cfg.modoUnica === 'bloquear' ? 'Bloquea el segundo inicio' : 'El nuevo inicio cierra el anterior'}</small></div>
        </section>
      )}

      {error && <div className="alert-box">{error}</div>}

      <section className="card">
        <h2>Usuarios</h2>
        <div className="table-wrap">
          <table className="compact">
            <thead><tr><th>Usuario</th><th>Rol</th><th>Sesión</th><th>Última actividad</th><th>Desde</th><th></th></tr></thead>
            <tbody>
              {lista.map((u) => {
                const esYo = u.id_usuario === yo.id_usuario;
                return (
                  <tr key={u.id_usuario} className={u.activo ? '' : 'inactivo'}>
                    <td>
                      <strong>{u.nombre}</strong>{esYo && <Badge tono="info">Tú</Badge>}
                      <small className="block">{u.correo}{u.empresas ? ` · ${u.empresas}` : ''}</small>
                    </td>
                    <td>{ROLES[u.rol]}</td>
                    <td>
                      {!u.activo ? <Badge tono="danger">Cuenta desactivada</Badge>
                        : u.id_sesion ? <><span className="dot on" />Conectado<small className="block">desde {fechaHora(u.creada_en)}</small></>
                        : <><span className="dot" />Sin sesión<small className="block">último acceso {fechaHora(u.ultimo_acceso)}</small></>}
                    </td>
                    <td>{u.id_sesion ? <>{hace(u.ultima_actividad)}<small className="block">se cierra {fechaHora(u.cierra_por_inactividad)} si no hay actividad</small></> : '—'}</td>
                    <td>{u.id_sesion ? <>{u.ip}<small className="block">{navegador(u.navegador)}</small></> : '—'}</td>
                    <td className="num nowrap">
                      {u.id_sesion && u.id_sesion !== infoSesion?.id_sesion && (
                        <button className="btn small" onClick={() => hacer(() => api.cerrarSesionDe(u.id_sesion))}>Cerrar sesión</button>
                      )}
                      {!esYo && (
                        <button className={`btn small ${u.activo ? 'ghost-dark' : ''}`} onClick={() => hacer(() => api.activarUsuario(u.id_usuario, !u.activo))}>
                          {u.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Historial de sesiones</h2>
        <div className="table-wrap">
          <table className="compact">
            <thead><tr><th>Usuario</th><th>Inicio</th><th>Fin</th><th>Duración</th><th>Desde</th><th>Estado</th></tr></thead>
            <tbody>
              {historial.datos?.map((s) => {
                const fin = s.cerrada_en ?? (s.activa ? null : s.ultima_actividad);
                const min = Math.round(((fin ? new Date(fin) : new Date()) - new Date(s.creada_en)) / 60000);
                const [texto, tono] = s.activa ? ['Activa', 'ok'] : (MOTIVOS[s.motivo_cierre] ?? ['Cerrada', 'muted']);
                return (
                  <tr key={s.id_sesion}>
                    <td>{s.correo}</td>
                    <td>{fechaHora(s.creada_en)}</td>
                    <td>{s.activa ? '—' : fechaHora(s.cerrada_en)}</td>
                    <td>{min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`}</td>
                    <td>{s.ip}<small className="block">{navegador(s.navegador)}</small></td>
                    <td><Badge tono={tono}>{texto}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
