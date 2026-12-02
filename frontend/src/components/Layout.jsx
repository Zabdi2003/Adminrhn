import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, CalendarCheck, CalendarClock, Banknote, Sparkles, FolderTree,
  ShieldCheck, DatabaseBackup, UserCircle, LogOut, Menu, IdCard, X, Info,
} from 'lucide-react';
import { useAuth, ROLES } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import SesionMonitor from './SesionMonitor.jsx';

const STAFF = ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'];

const GRUPOS = [
  { titulo: 'Operación', items: [
    { to: '/panel', label: 'Panel', icono: LayoutDashboard, roles: STAFF },
    { to: '/empleados', label: 'Empleados', icono: Users, roles: STAFF },
    { to: '/asistencias', label: 'Asistencias', icono: CalendarCheck, roles: STAFF },
    { to: '/permisos', label: 'Permisos', icono: CalendarClock, roles: STAFF },
  ] },
  { titulo: 'Nómina', items: [
    { to: '/nominas', label: 'Nóminas', icono: Banknote, roles: STAFF },
    { to: '/alertas', label: 'Alertas de auditoría', icono: Sparkles, roles: STAFF, contador: true },
  ] },
  { titulo: 'Administración', items: [
    { to: '/catalogos', label: 'Catálogos', icono: FolderTree, roles: STAFF },
    { to: '/usuarios', label: 'Usuarios y sesiones', icono: ShieldCheck, roles: ['SUPER_ADMIN'] },
    { to: '/respaldos', label: 'Respaldos', icono: DatabaseBackup, roles: ['SUPER_ADMIN'] },
  ] },
];

const iniciales = (nombre = '') => nombre.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export default function Layout() {
  const { usuario, salir, puede, aviso, setAviso } = useAuth();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [pendientes, setPendientes] = useState(0);
  const esEmpleado = usuario.rol === 'EMPLEADO';

  useEffect(() => { setMenu(false); }, [pathname]);
  // Contador de alertas sin revisar en el menú
  useEffect(() => {
    if (esEmpleado) return;
    api.alertas({ revisada: 'false' }).then((l) => setPendientes(l.length)).catch(() => {});
  }, [pathname, esEmpleado]);

  const grupos = esEmpleado
    ? [{ titulo: 'Mi espacio', items: [
        { to: `/empleados/${usuario.id_empleado}`, label: 'Mi ficha', icono: IdCard },
        { to: '/permisos', label: 'Mis permisos', icono: CalendarClock },
      ] }]
    : GRUPOS.map((g) => ({ ...g, items: g.items.filter((i) => puede(...i.roles)) })).filter((g) => g.items.length);

  return (
    <div className={`shell ${menu ? 'menu-abierto' : ''}`}>
      <aside className="sidebar" aria-label="Menú principal">
        <div className="brand">
          <span className="brand-mark">RH</span>
          <div>
            <strong>AdminRHN</strong>
            <small>Nómina y RRHH multiempresa</small>
          </div>
        </div>
        <nav>
          {grupos.map((g) => (
            <div key={g.titulo} className="nav-grupo">
              <p className="nav-title">{g.titulo}</p>
              {g.items.map(({ to, label, icono: Icono, contador }) => (
                <NavLink key={to} to={to} end={to === '/empleados'} className="nav-link">
                  <Icono aria-hidden="true" />
                  {label}
                  {contador && pendientes > 0 && <span className="contador" aria-label={`${pendientes} sin revisar`}>{pendientes}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="user-box">
          <SesionMonitor />
          <NavLink to="/perfil" className="user-card">
            <span className="avatar">{iniciales(usuario.nombre)}</span>
            <span>
              <strong>{usuario.nombre}</strong>
              <small>{ROLES[usuario.rol]}</small>
            </span>
            <UserCircle size={16} style={{ marginLeft: 'auto', color: 'var(--tinta-3)' }} aria-hidden="true" />
          </NavLink>
          <button className="btn ghost full" onClick={() => salir()} style={{ justifyContent: 'flex-start', marginTop: 4 }}>
            <LogOut /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div>
        <div className="menu-movil">
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Abrir menú"><Menu /></button>
          <strong>AdminRHN</strong>
        </div>
        <main className="content">
          {aviso && (
            <div className="info-box closable">
              <Info />
              <span>{aviso.texto}</span>
              <button className="icon-btn" onClick={() => setAviso(null)} aria-label="Cerrar aviso"><X /></button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
      {menu && <button className="overlay" onClick={() => setMenu(false)} aria-label="Cerrar menú" />}
    </div>
  );
}
