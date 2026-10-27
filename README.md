# Nómina Despacho · Plataforma de RRHH y nómina multi-empresa

Sistema para un despacho contable que administra a varias empresas cliente:
empleados, asistencias (registro electrónico 2027), permisos, nómina y auditoría con IA.

**Stack:** React + Vite · Node.js + Express · PostgreSQL · Claude API (opcional)

## Base de datos
Orden de carga (PostgreSQL 18, puerto 5433):
```cmd
psql -U postgres -p 5433 -d rrhh_nomina -f database\schema.sql
psql -U postgres -p 5433 -d rrhh_nomina -f database\migraciones\001_mejoras_despacho.sql
psql -U postgres -p 5433 -d rrhh_nomina -f database\migraciones\002_login_y_datos_demo.sql
psql -U postgres -p 5433 -d rrhh_nomina -f database\migraciones\003_sesiones.sql
```

## Levantar en local
Doble clic en `iniciar.bat`, o a mano en dos ventanas:
```cmd
cd /d "D:\proyecto lua\backend"  &&  npm run dev      & rem http://localhost:3000
cd /d "D:\proyecto lua\frontend" &&  npm run dev      & rem http://localhost:5173
```
La primera vez: `npm install` en cada carpeta y copiar `backend\.env.example` a `backend\.env`.

## Cuentas de prueba (contraseña `Demo2026!`)
| Correo | Rol | Ve |
|---|---|---|
| despacho@nominadespacho.mx | SUPER_ADMIN | Todas las empresas |
| sofia.ramirez@tecnomorelia.com | CONTADOR | Nexos Agro y TecnoMorelia; opera nómina |
| admin.rh@nexosagro.com | ADMIN_EMPRESA | Solo Nexos Agro; no paga nómina |
| mariana.lopez@nexosagro.com | EMPLEADO | Su ficha y sus permisos |

## Módulos
- **Panel:** resumen por empresa cliente (alertas, permisos, incidencias, contratos vencidos).
- **Empleados:** consulta, ficha y alta (empleado + contrato en una transacción).
- **Alta desde documento (IA):** sube CURP, constancia fiscal o NSS y se prellena el formulario.
  Sin IA lee PDF con texto por reglas; con IA también lee imágenes y PDF escaneados.
- **Asistencias:** registro con sugerencia de retardo, límite de 12 h diarias y resumen por empleado.
- **Permisos:** solicitud y bandeja con pre-evaluación (saldo de vacaciones LFT 2023 y empalmes en el departamento).
  Al aprobar vacaciones o incapacidad se reflejan en asistencias.
- **Nómina:** periodos, recibos con neto, captura de conceptos, sueldo base automático con faltas descontadas.
- **Auditoría con IA:** reglas SQL revisan todos los recibos; la IA solo explica los hallazgos y nunca recibe
  nombres, CURP, RFC ni NSS. Una nómina no se puede marcar como PAGADA con alertas ALTA sin revisar.
- **Catálogos:** empresas, sucursales, departamentos, puestos y conceptos.

## Control de sesiones (reto 2)
- Cada inicio de sesión se guarda en la tabla `sesiones` (IP, navegador, inicio, última actividad, motivo de cierre).
- **Una sola sesión activa por usuario**, garantizada por un índice único parcial en PostgreSQL
  (`uk_una_sesion_activa`), aunque lleguen varios inicios al mismo tiempo.
- **Tiempo:** se cierra tras `SESION_INACTIVIDAD_MIN` minutos sin actividad (30 por defecto) o al cumplir
  `SESION_MAX_HORAS` (8). La interfaz avisa 2 minutos antes y permite “Seguir conectado”.
- **Cerrar sesión** la invalida en el servidor (el token deja de servir aunque alguien lo haya copiado).
- `SESION_UNICA=reemplazar` (por defecto): el nuevo inicio cierra el anterior y esa ventana muestra por qué.
  `SESION_UNICA=bloquear`: no deja entrar mientras haya otra sesión activa.
- **Usuarios y sesiones** (solo SUPER_ADMIN): quién está conectado y desde dónde, cerrar la sesión de alguien,
  desactivar o reactivar cuentas, e historial con el motivo de cada cierre.

## Activar la IA
En `backend\.env`:
```
ANTHROPIC_API_KEY=tu_llave
IA_MODEL=claude-haiku-5-5
```
Sin llave el sistema funciona completo usando solo reglas.

## API
| Método | Ruta | Rol |
|---|---|---|
| POST | /api/auth/login · GET /api/auth/me | Público / sesión |
| GET | /api/panel | Staff |
| GET/POST | /api/empresas, /sucursales, /departamentos, /puestos, /conceptos | Staff (alta de empresa: SUPER_ADMIN) |
| GET/POST | /api/empleados · GET /api/empleados/:id | Staff · el empleado solo su ficha |
| POST | /api/ia/extraer-documento | Staff |
| GET/POST | /api/asistencias · GET /api/asistencias/resumen | Staff |
| GET/POST | /api/permisos · PATCH /api/permisos/:id · GET /api/permisos/saldo/:id | Todos (empleado: solo los suyos) |
| GET/POST | /api/nominas · GET /api/nominas/:id | Staff · crear: SUPER_ADMIN, CONTADOR |
| POST/DELETE | /api/nominas/:id/detalles · POST /generar-sueldos · POST /auditar · PATCH /estatus | SUPER_ADMIN, CONTADOR |
| GET | /api/alertas · PATCH /api/alertas/:id | Staff · revisar: SUPER_ADMIN, CONTADOR |
| POST | /api/auth/logout | Sesión |
| GET/PATCH | /api/admin/usuarios · /api/admin/usuarios/:id | SUPER_ADMIN |
| GET/DELETE | /api/admin/sesiones · /api/admin/sesiones/:id | SUPER_ADMIN |
