const TONOS = {
  ACTIVO: 'ok', INACTIVO: 'muted', LICENCIA: 'warn', BAJA: 'danger',
  APROBADO: 'ok', PENDIENTE: 'warn', RECHAZADO: 'danger',
  ASISTENCIA: 'ok', RETARDO: 'warn', FALTA: 'danger', INCAPACIDAD: 'info', VACACIONES: 'info',
};

export default function Badge({ children, tono }) {
  return <span className={`badge ${tono ?? TONOS[children] ?? 'muted'}`}>{children}</span>;
}
