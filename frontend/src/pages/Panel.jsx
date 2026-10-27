import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useCarga } from '../hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import Badge from '../components/Badge.jsx';
import { fecha } from '../utils.js';

const Metrica = ({ label, valor, tono, to }) => (
  <Link to={to} className={`metric ${valor > 0 && tono ? tono : ''}`}>
    <strong>{valor}</strong>
    <span>{label}</span>
  </Link>
);

export default function Panel() {
  const { usuario } = useAuth();
  const { datos, error } = useCarga(() => api.panel());

  if (error) return <div className="alert-box">{error}</div>;
  if (!datos) return <p className="sub">Cargando…</p>;

  const total = (k) => datos.empresas.reduce((t, e) => t + e[k], 0);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Hola, {usuario.nombre.split(' ')[0]}</h1>
          <p className="sub">Resumen de {datos.empresas.length} empresa(s) cliente</p>
        </div>
      </header>

      <section className="stats four">
        <div className="stat"><span>Empleados activos</span><strong>{total('empleados_activos')}</strong></div>
        <div className={`stat ${total('alertas_pendientes') ? 'alert' : ''}`}><span>Alertas de nómina sin revisar</span><strong>{total('alertas_pendientes')}</strong></div>
        <div className={`stat ${total('permisos_pendientes') ? 'warn' : ''}`}><span>Permisos por aprobar</span><strong>{total('permisos_pendientes')}</strong></div>
        <div className={`stat ${total('contratos_vencidos') ? 'alert' : ''}`}><span>Contratos vencidos</span><strong>{total('contratos_vencidos')}</strong></div>
      </section>

      {!datos.ia_configurada && (
        <div className="info-box">
          La IA no está configurada: la auditoría de nómina usa solo reglas y la lectura de documentos solo acepta PDF con texto.
          Agrega <code>ANTHROPIC_API_KEY</code> en <code>backend/.env</code> para activarla.
        </div>
      )}

      <div className="empresa-grid">
        {datos.empresas.map((e) => (
          <section key={e.id_empresa} className="card empresa-card">
            <div className="empresa-head">
              <div>
                <h2>{e.nombre_comercial}</h2>
                <small className="mono">{e.rfc}</small>
              </div>
              {e.ultima_nomina && <Badge>{e.ultima_nomina.estatus}</Badge>}
            </div>
            {e.ultima_nomina && (
              <Link to={`/nominas/${e.ultima_nomina.id_nomina}`} className="nomina-link">
                {e.ultima_nomina.periodo_nombre} · pago {fecha(e.ultima_nomina.fecha_pago)} →
              </Link>
            )}
            <div className="metrics">
              <Metrica label="Empleados" valor={e.empleados_activos} to={`/empleados`} />
              <Metrica label="Alertas IA" valor={e.alertas_pendientes} tono="danger" to="/alertas" />
              <Metrica label="Permisos" valor={e.permisos_pendientes} tono="warn" to="/permisos" />
              <Metrica label="Faltas y retardos (30 d)" valor={e.incidencias_30d} tono="warn" to="/asistencias" />
              <Metrica label="Contratos vencidos" valor={e.contratos_vencidos} tono="danger" to="/empleados" />
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
