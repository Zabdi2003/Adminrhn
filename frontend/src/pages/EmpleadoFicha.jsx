import { useEffect, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Badge from '../components/Badge.jsx';
import { nombreCompleto, fecha, dinero, iniciales } from '../utils.js';

const Dato = ({ label, children, mono }) => (
  <div className="dato">
    <span>{label}</span>
    <strong className={mono ? 'mono' : ''}>{children ?? '—'}</strong>
  </div>
);

export default function EmpleadoFicha() {
  const { id } = useParams();
  const { state } = useLocation();
  const { usuario } = useAuth();
  const esEmpleado = usuario.rol === 'EMPLEADO';
  const [e, setE] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.empleado(id).then(setE).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="alert-box">{error}</div>;
  if (!e) return <p className="sub">Cargando…</p>;

  const c = e.contrato;

  return (
    <>
      {!esEmpleado && <Link to="/empleados" className="back">← Empleados</Link>}
      {state?.creado && <div className="ok-box">Empleado registrado correctamente.</div>}

      <header className="page-head">
        <div className="person big">
          <span className="avatar">{iniciales(e)}</span>
          <div>
            <h1>{nombreCompleto(e)}</h1>
            <p className="sub">{e.puesto} · {e.departamento} · {e.empresa}</p>
          </div>
        </div>
        <div className="head-actions">
          <Badge>{e.estatus}</Badge>
          {esEmpleado && <Link to="/permisos" className="btn primary">Solicitar permiso</Link>}
        </div>
      </header>

      {c?.vencido && (
        <div className="alert-box">
          El contrato de {c.tipo_contrato.toLowerCase()} venció el {fecha(c.fecha_fin)} y el empleado sigue como {e.estatus}.
          Hay que renovarlo o registrar la baja.
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <h2>Datos personales</h2>
          <div className="datos">
            <Dato label="No. de empleado" mono>{e.numero_empleado}</Dato>
            <Dato label="Fecha de ingreso">{fecha(e.fecha_ingreso)}</Dato>
            <Dato label="CURP" mono>{e.curp}</Dato>
            <Dato label="RFC" mono>{e.rfc}</Dato>
            <Dato label="NSS" mono>{e.nss}</Dato>
            <Dato label="Sucursal">{e.sucursal}</Dato>
            <Dato label="Correo">{e.correo_institucional}</Dato>
          </div>
        </section>

        <section className="card">
          <h2>Contrato vigente</h2>
          {c ? (
            <div className="datos">
              <Dato label="Tipo">{c.tipo_contrato}</Dato>
              <Dato label="Vigencia">{fecha(c.fecha_inicio)} – {c.fecha_fin ? fecha(c.fecha_fin) : 'Indefinida'}</Dato>
              <Dato label="Salario diario">{dinero(c.salario_diario)}</Dato>
              <Dato label="Salario diario integrado">{dinero(c.salario_diario_integrado)}</Dato>
              <Dato label="Salario base del puesto (mensual)">{dinero(e.salario_base_mensual)}</Dato>
            </div>
          ) : <p className="sub">Sin contrato registrado.</p>}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Asistencias recientes</h2>
          <table className="compact">
            <thead><tr><th>Fecha</th><th>Entrada</th><th>Salida</th><th>Estatus</th></tr></thead>
            <tbody>
              {e.asistencias.map((a) => (
                <tr key={a.id_asistencia}>
                  <td>{fecha(a.fecha)}</td>
                  <td className="mono">{a.hora_entrada?.slice(0, 5) ?? '—'}</td>
                  <td className="mono">{a.hora_salida?.slice(0, 5) ?? '—'}</td>
                  <td><Badge>{a.estatus}</Badge></td>
                </tr>
              ))}
              {!e.asistencias.length && <tr><td colSpan="4" className="empty">Sin registros.</td></tr>}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Permisos e incapacidades</h2>
          <table className="compact">
            <thead><tr><th>Tipo</th><th>Del</th><th>Al</th><th>Estado</th></tr></thead>
            <tbody>
              {e.permisos.map((p) => (
                <tr key={p.id_solicitud}>
                  <td>{p.tipo.replaceAll('_', ' ')}</td>
                  <td>{fecha(p.fecha_inicio)}</td>
                  <td>{fecha(p.fecha_fin)}</td>
                  <td><Badge>{p.estado_aprobacion}</Badge></td>
                </tr>
              ))}
              {!e.permisos.length && <tr><td colSpan="4" className="empty">Sin solicitudes.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
