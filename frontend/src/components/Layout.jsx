import { NavLink, Outlet } from 'react-router-dom';
import { useAuth, ROLES } from '../context/AuthContext.jsx';
import SesionMonitor from './SesionMonitor.jsx';

const MENU = [
  { to: '/panel', label: 'Panel', roles: ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'] },
  { to: '/empleados', label: 'Empleados', roles: ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'], end: true },
  { to: '/asistencias', label: 'Asistencias', roles: ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'] },
  { to: '/permisos', label: 'Permisos', roles: ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'] },
  { to: '/nominas', label: 'Nómina', roles: ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'] },
  { to: '/alertas', label: 'Alertas IA', roles: ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'] },
  { to: '/catalogos', label: 'Catálogos', roles: ['SUPER_ADMIN', 'CONTADOR', 'ADMIN_EMPRESA'] },
  { to: '/usuarios', label: 'Usuarios y sesiones', roles: ['SUPER_ADMIN'] },
];

export default function Layout() {
  const { usuario, empresas, salir, puede, aviso, setAviso } = useAuth();
  const esEmpleado = usuario.rol === 'EMPLEADO';

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">N</span>
          <div>
            <strong>Nómina Despacho</strong>
            <small>RRHH multi-empresa</small>
          </div>
        </div>
        <nav>
          {esEmpleado ? (
            <>
              <p className="nav-title">Mi espacio</p>
              <NavLink to={`/empleados/${usuario.id_empleado}`} className="nav-link">Mi ficha</NavLink>
              <NavLink to="/permisos" className="nav-link">Mis permisos</NavLink>
            </>
          ) : (
            <>
              <p className="nav-title">Módulos</p>
              {MENU.filter((m) => puede(...m.roles)).map((m) => (
                <NavLink key={m.to} to={m.to} end={m.end} className="nav-link">{m.label}</NavLink>
              ))}
            </>
          )}
        </nav>
        <div className="user-box">
          <strong>{usuario.nombre}</strong>
          <small>{ROLES[usuario.rol]}</small>
          {!esEmpleado && empresas.length > 0 && (
            <small className="empresas">{empresas.map((e) => e.nombre_comercial).join(' · ')}</small>
          )}
          <SesionMonitor />
          <button className="btn ghost" onClick={() => salir()}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="content">
        {aviso && (
          <div className="info-box closable">
            <span>{aviso.texto}</span>
            <button onClick={() => setAviso(null)} aria-label="Cerrar aviso">×</button>
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
