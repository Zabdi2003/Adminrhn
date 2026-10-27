import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO = [
  { correo: 'despacho@nominadespacho.mx', rol: 'Dueño del despacho', nota: 'Ve todas las empresas' },
  { correo: 'sofia.ramirez@tecnomorelia.com', rol: 'Contadora', nota: 'Nómina de 2 empresas' },
  { correo: 'admin.rh@nexosagro.com', rol: 'Admin. de empresa', nota: 'Solo Nexos Agro' },
  { correo: 'mariana.lopez@nexosagro.com', rol: 'Empleada', nota: 'Su ficha y permisos' },
];

export default function Login() {
  const { entrar, aviso } = useAuth();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      await entrar(correo, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <section className="login-hero">
        <span className="brand-mark big">N</span>
        <h1>Nómina Despacho</h1>
        <p>Asistencias, permisos y nómina de todas tus empresas cliente en un solo lugar, con auditoría de IA antes de pagar.</p>
      </section>

      <section className="login-card">
        <h2>Iniciar sesión</h2>
        {aviso && <div className="info-box">{aviso.texto}</div>}
        <form onSubmit={enviar}>
          <label className="field">
            <span>Correo</span>
            <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} autoFocus required />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error && <div className="alert-box">{error}</div>}
          <button className="btn primary full" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        </form>

        <div className="demo">
          <p>Cuentas de prueba · contraseña <code>Demo2026!</code></p>
          {DEMO.map((d) => (
            <button key={d.correo} type="button" className="demo-user"
                    onClick={() => { setCorreo(d.correo); setPassword('Demo2026!'); }}>
              <strong>{d.rol}</strong>
              <small>{d.correo} · {d.nota}</small>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
