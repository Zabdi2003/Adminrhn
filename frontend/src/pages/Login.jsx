import { useState } from 'react';
import { LogIn, Sparkles, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { CampoPassword } from '../components/CampoPassword.jsx';
import { Girando } from '../components/UI.jsx';

function ReciboAuditado() {
  return (
    <div className="recibo" aria-hidden="true">
      <div className="recibo-cab">
        <strong>Recibo de nómina</strong>
        <span>1a quincena · octubre</span>
      </div>
      <div className="recibo-linea"><span>Sueldo base</span><span className="monto">$9,000.00</span></div>
      <div className="recibo-linea marcada">
        <span>Bono de puntualidad</span><span className="monto">$600.00</span>
        <span className="recibo-nota"><Sparkles />5 retardos en el periodo</span>
      </div>
      <div className="recibo-linea"><span>Retención ISR</span><span className="monto">−$1,150.00</span></div>
      <div className="recibo-linea"><span>Cuota IMSS</span><span className="monto">−$270.00</span></div>
      <div className="recibo-total"><span>Neto a pagar</span><span className="monto">$8,180.00</span></div>
      <span className="sello-revision">REVISAR</span>
    </div>
  );
}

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
      await entrar(correo.trim(), password);
    } catch (err) {
      setError(err.message);
      setPassword('');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <section className="login-form">
        <div className="brand">
          <span className="brand-mark">RH</span>
          <div>
            <strong>AdminRHN</strong>
            <small>Nómina y RRHH multiempresa</small>
          </div>
        </div>
        <h1>Inicia sesión</h1>
        <p>Usa el correo y la contraseña que te dio el administrador del despacho.</p>

        {aviso && <div className="info-box"><Info /><span>{aviso.texto}</span></div>}

        <form onSubmit={enviar}>
          <label className="field">
            <span>Correo</span>
            <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="username" autoFocus required />
          </label>
          <CampoPassword label="Contraseña" value={password} onChange={setPassword} />
          {error && <div className="alert-box" role="alert">{error}</div>}
          <button className="btn primary big full" disabled={enviando}>
            {enviando ? <><Girando /> Entrando…</> : <><LogIn /> Entrar</>}
          </button>
        </form>
        <p className="login-pie">¿Olvidaste tu contraseña? Pide al administrador del despacho que la restablezca desde Usuarios y sesiones.</p>
      </section>

      <section className="login-arte">
        <h2>Cada nómina se revisa antes de pagarse.</h2>
        <p>Asistencias, permisos y recibos de todas tus empresas cliente en un solo lugar. Las reglas revisan cada recibo y la IA explica lo que no cuadra.</p>
        <ReciboAuditado />
      </section>
    </div>
  );
}
