import { NavLink, Outlet } from 'react-router-dom';

const MODULOS = [
  { to: '/empleados', label: 'Empleados' },
  { to: '/empleados/nuevo', label: 'Registrar empleado' },
];

const PROXIMOS = ['Asistencias', 'Permisos', 'Nómina', 'Alertas IA'];

export default function Layout() {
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
          <p className="nav-title">Módulos</p>
          {MODULOS.map((m) => (
            <NavLink key={m.to} to={m.to} end className="nav-link">
              {m.label}
            </NavLink>
          ))}
          <p className="nav-title">Próximamente</p>
          {PROXIMOS.map((p) => (
            <span key={p} className="nav-link disabled">{p}</span>
          ))}
        </nav>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
