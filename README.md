# Nómina Despacho · Plataforma de RRHH multi-empresa

## Requisitos
- Node.js 22, PostgreSQL 18 (puerto 5433) con la BD `rrhh_nomina` cargada
  (`database/schema.sql` + `database/migraciones/001_mejoras_despacho.sql`).

## Levantar en local (dos ventanas de CMD)

**Backend** (http://localhost:3000)
```cmd
cd backend
copy .env.example .env      & rem luego pon tu contraseña en DB_PASSWORD
npm install
npm run dev
```

**Frontend** (http://localhost:5173)
```cmd
cd frontend
npm install
npm run dev
```

## API disponible
| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/health | Estado de la API y conteos |
| GET | /api/empresas | Empresas cliente |
| POST | /api/empresas | Alta de empresa |
| GET | /api/sucursales?id_empresa= | Sucursales |
| GET | /api/departamentos?id_empresa= | Departamentos |
| GET | /api/puestos?id_empresa= | Puestos (filtrados por empresa vía departamento) |
| GET | /api/empleados?q=&id_empresa=&estatus= | Consulta de empleados |
| GET | /api/empleados/:id | Ficha: contrato, asistencias y permisos |
| POST | /api/empleados | Alta de empleado + contrato (transacción) |
