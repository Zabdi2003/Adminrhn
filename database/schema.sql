-- =============================================================================
-- PROYECTO: Plataforma de RRHH y Nómina Multi-Empresa
-- MOTOR: PostgreSQL
-- =============================================================================

-- Limpieza preventiva de tablas si ya existen (respetando orden de dependencias)
DROP TABLE IF EXISTS nominas_detalles CASCADE;
DROP TABLE IF EXISTS nominas_cabecera CASCADE;
DROP TABLE IF EXISTS conceptos_nomina CASCADE;
DROP TABLE IF EXISTS solicitudes_permisos CASCADE;
DROP TABLE IF EXISTS asistencias CASCADE;
DROP TABLE IF EXISTS contratos CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;
DROP TABLE IF EXISTS empleados CASCADE;
DROP TABLE IF EXISTS puestos CASCADE;
DROP TABLE IF EXISTS departamentos CASCADE;
DROP TABLE IF EXISTS sucursales CASCADE;
DROP TABLE IF EXISTS empresas CASCADE;

-- -----------------------------------------------------------------------------
-- 1. ESTRUCTURA DE TABLAS (DDL)
-- -----------------------------------------------------------------------------

-- Módulo 1: Multi-Empresa y Estructura Organizacional
CREATE TABLE empresas (
    id_empresa SERIAL PRIMARY KEY,
    rfc VARCHAR(13) UNIQUE NOT NULL,
    razon_social VARCHAR(150) NOT NULL,
    nombre_comercial VARCHAR(100) NOT NULL,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE sucursales (
    id_sucursal SERIAL PRIMARY KEY,
    id_empresa INT NOT NULL REFERENCES empresas(id_empresa) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    direccion TEXT NOT NULL
);

CREATE TABLE departamentos (
    id_departamento SERIAL PRIMARY KEY,
    id_empresa INT NOT NULL REFERENCES empresas(id_empresa) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL
);

CREATE TABLE puestos (
    id_puesto SERIAL PRIMARY KEY,
    id_departamento INT NOT NULL REFERENCES departamentos(id_departamento) ON DELETE CASCADE,
    titulo_puesto VARCHAR(100) NOT NULL,
    salario_base_mensual NUMERIC(12, 2) NOT NULL CHECK (salario_base_mensual > 0)
);

-- Módulo 2: Empleados y Contratación
CREATE TABLE empleados (
    id_empleado SERIAL PRIMARY KEY,
    id_empresa INT NOT NULL REFERENCES empresas(id_empresa) ON DELETE CASCADE,
    id_puesto INT NOT NULL REFERENCES puestos(id_puesto) ON DELETE RESTRICT,
    numero_empleado VARCHAR(20) NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    primer_apellido VARCHAR(100) NOT NULL,
    segundo_apellido VARCHAR(100),
    curp VARCHAR(18) UNIQUE NOT NULL,
    rfc VARCHAR(13) UNIQUE NOT NULL,
    nss VARCHAR(11) UNIQUE NOT NULL,
    correo_institucional VARCHAR(120) UNIQUE NOT NULL,
    fecha_ingreso DATE NOT NULL,
    estatus VARCHAR(20) NOT NULL DEFAULT 'ACTIVO' CHECK (estatus IN ('ACTIVO', 'INACTIVO', 'LICENCIA', 'BAJA')),
    CONSTRAINT uk_empresa_num_empleado UNIQUE (id_empresa, numero_empleado)
);

CREATE TABLE contratos (
    id_contrato SERIAL PRIMARY KEY,
    id_empleado INT NOT NULL REFERENCES empleados(id_empleado) ON DELETE CASCADE,
    tipo_contrato VARCHAR(50) NOT NULL CHECK (tipo_contrato IN ('INDETERMINADO', 'DETERMINADO', 'PRUEBA')),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    salario_diario NUMERIC(10, 2) NOT NULL CHECK (salario_diario > 0),
    salario_diario_integrado NUMERIC(10, 2) NOT NULL CHECK (salario_diario_integrado >= salario_diario)
);

-- Módulo 3: Control Operativo y Asistencias
CREATE TABLE asistencias (
    id_asistencia SERIAL PRIMARY KEY,
    id_empleado INT NOT NULL REFERENCES empleados(id_empleado) ON DELETE CASCADE,
    fecha DATE NOT NULL,
    hora_entrada TIME,
    hora_salida TIME,
    estatus VARCHAR(20) NOT NULL CHECK (estatus IN ('ASISTENCIA', 'FALTA', 'RETARDO', 'INCAPACIDAD', 'VACACIONES')),
    CONSTRAINT uk_empleado_fecha_asistencia UNIQUE (id_empleado, fecha)
);

CREATE TABLE solicitudes_permisos (
    id_solicitud SERIAL PRIMARY KEY,
    id_empleado INT NOT NULL REFERENCES empleados(id_empleado) ON DELETE CASCADE,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('VACACIONES', 'INCAPACIDAD', 'PERMISO_GOCE', 'PERMISO_SIN_GOCE')),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    estado_aprobacion VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estado_aprobacion IN ('PENDIENTE', 'APROBADO', 'RECHAZADO')),
    CHECK (fecha_fin >= fecha_inicio)
);

-- Módulo 4: Cálculo y Pago de Nómina
CREATE TABLE conceptos_nomina (
    id_concepto SERIAL PRIMARY KEY,
    codigo VARCHAR(10) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(15) NOT NULL CHECK (tipo IN ('PERCEPCION', 'DEDUCCION'))
);

CREATE TABLE nominas_cabecera (
    id_nomina SERIAL PRIMARY KEY,
    id_empresa INT NOT NULL REFERENCES empresas(id_empresa) ON DELETE CASCADE,
    periodo_nombre VARCHAR(100) NOT NULL,
    tipo_periodo VARCHAR(20) NOT NULL CHECK (tipo_periodo IN ('SEMANAL', 'CATORCENAL', 'QUINCENAL', 'MENSUAL')),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    fecha_pago DATE NOT NULL,
    estatus VARCHAR(20) NOT NULL DEFAULT 'BORRADOR' CHECK (estatus IN ('BORRADOR', 'CALCULADA', 'PAGADA', 'CANCELADA')),
    CHECK (fecha_fin >= fecha_inicio)
);

CREATE TABLE nominas_detalles (
    id_detalle SERIAL PRIMARY KEY,
    id_nomina INT NOT NULL REFERENCES nominas_cabecera(id_nomina) ON DELETE CASCADE,
    id_empleado INT NOT NULL REFERENCES empleados(id_empleado) ON DELETE CASCADE,
    id_concepto INT NOT NULL REFERENCES conceptos_nomina(id_concepto) ON DELETE RESTRICT,
    monto NUMERIC(10, 2) NOT NULL CHECK (monto >= 0)
);

-- Módulo 5: Usuarios y Seguridad
CREATE TABLE usuarios (
    id_usuario SERIAL PRIMARY KEY,
    id_empresa INT NOT NULL REFERENCES empresas(id_empresa) ON DELETE CASCADE,
    id_empleado INT REFERENCES empleados(id_empleado) ON DELETE SET NULL,
    correo VARCHAR(120) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(25) NOT NULL CHECK (rol IN ('SUPER_ADMIN', 'ADMIN_EMPRESA', 'CONTADOR', 'EMPLEADO'))
);


-- -----------------------------------------------------------------------------
-- 2. INSERCIÓN DE DATOS DE PRUEBA (DML)
-- -----------------------------------------------------------------------------

-- 1. Empresas
INSERT INTO empresas (rfc, razon_social, nombre_comercial) VALUES
('NEX080415ABC', 'Nexos Agroforestal S.A. de C.V.', 'Nexos Agro'),
('TEC120901XYZ', 'Tecnología e Innovación Morelia S. de R.L.', 'TecnoMorelia');

-- 2. Sucursales
INSERT INTO sucursales (id_empresa, nombre, direccion) VALUES
(1, 'Matriz Morelia', 'Av. Camelinas #1234, Col. Las Américas, Morelia, Michoacán'),
(1, 'Sede Uruapan', 'Av. Latinoamericana #500, Uruapan, Michoacán'),
(2, 'Oficinas Centro', 'Calle Madero Poniente #850, Col. Centro, Morelia, Michoacán');

-- 3. Departamentos
INSERT INTO departamentos (id_empresa, nombre) VALUES
(1, 'Recursos Humanos'),
(1, 'Operaciones Agrícolas'),
(2, 'Desarrollo de Software'),
(2, 'Contabilidad y Finanzas');

-- 4. Puestos
INSERT INTO puestos (id_departamento, titulo_puesto, salario_base_mensual) VALUES
(1, 'Gerente de Recursos Humanos', 28000.00),
(2, 'Supervisora de Campo', 18000.00),
(3, 'Desarrollador Full Stack Senior', 35000.00),
(4, 'Analista Contable', 22000.00);

-- 5. Empleados
INSERT INTO empleados (id_empresa, id_puesto, numero_empleado, nombres, primer_apellido, segundo_apellido, curp, rfc, nss, correo_institucional, fecha_ingreso) VALUES
(1, 1, 'EMP-001', 'Carlos', 'Gómez', 'Hernández', 'GOHC850110HMCGR01', 'GOHC850110AB1', '12345678901', 'carlos.gomez@nexosagro.com', '2023-01-15'),
(1, 2, 'EMP-002', 'Mariana', 'López', 'Ruiz', 'LORM920520MMCNZ02', 'LORM920520CD2', '98765432109', 'mariana.lopez@nexosagro.com', '2023-06-01'),
(2, 3, 'EMP-001', 'Alejandro', 'Martínez', 'Torres', 'MATA901105HMCGR03', 'MATA901105EF3', '45678901234', 'alejandro.martinez@tecnomorelia.com', '2022-03-10'),
(2, 4, 'EMP-002', 'Sofía', 'Ramírez', 'Díaz', 'RADS950812MMCNZ04', 'RADS950812GH4', '65432109876', 'sofia.ramirez@tecnomorelia.com', '2024-02-01');

-- 6. Contratos
INSERT INTO contratos (id_empleado, tipo_contrato, fecha_inicio, fecha_fin, salario_diario, salario_diario_integrado) VALUES
(1, 'INDETERMINADO', '2023-01-15', NULL, 933.33, 975.50),
(2, 'INDETERMINADO', '2023-06-01', NULL, 600.00, 627.12),
(3, 'INDETERMINADO', '2022-03-10', NULL, 1166.66, 1219.38),
(4, 'PRUEBA', '2024-02-01', '2024-05-01', 733.33, 766.48);

-- 7. Asistencias
INSERT INTO asistencias (id_empleado, fecha, hora_entrada, hora_salida, estatus) VALUES
(1, '2026-10-01', '08:58:00', '18:02:00', 'ASISTENCIA'),
(2, '2026-10-01', '09:12:00', '18:00:00', 'RETARDO'),
(3, '2026-10-01', '09:00:00', '18:05:00', 'ASISTENCIA'),
(4, '2026-10-01', NULL, NULL, 'INCAPACIDAD');

-- 8. Solicitudes de Permisos
INSERT INTO solicitudes_permisos (id_empleado, tipo, fecha_inicio, fecha_fin, estado_aprobacion) VALUES
(1, 'VACACIONES', '2026-11-01', '2026-11-05', 'APROBADO'),
(4, 'INCAPACIDAD', '2026-10-01', '2026-10-03', 'APROBADO');

-- 9. Conceptos de Nómina
INSERT INTO conceptos_nomina (codigo, nombre, tipo) VALUES
('P001', 'Sueldo Base', 'PERCEPCION'),
('P002', 'Bono de Puntualidad', 'PERCEPCION'),
('D001', 'Retención ISR', 'DEDUCCION'),
('D002', 'Cuota IMSS Empleado', 'DEDUCCION');

-- 10. Nóminas Cabecera
INSERT INTO nominas_cabecera (id_empresa, periodo_nombre, tipo_periodo, fecha_inicio, fecha_fin, fecha_pago, estatus) VALUES
(1, 'Primera Quincena Octubre 2026', 'QUINCENAL', '2026-10-01', '2026-10-15', '2026-10-15', 'CALCULADA'),
(2, 'Primera Quincena Octubre 2026', 'QUINCENAL', '2026-10-01', '2026-10-15', '2026-10-15', 'CALCULADA');

-- 11. Nóminas Detalles (Desglose individual)
INSERT INTO nominas_detalles (id_nomina, id_empleado, id_concepto, monto) VALUES
-- Empleado 1 (Carlos Gómez - Nexos Agro)
(1, 1, 1, 14000.00), -- Sueldo Quincenal
(1, 1, 2, 1000.00),  -- Bono
(1, 1, 3, 2200.50),  -- ISR
(1, 1, 4, 420.00),   -- IMSS
-- Empleado 3 (Alejandro Martínez - TecnoMorelia)
(2, 3, 1, 17500.00), -- Sueldo Quincenal
(2, 3, 3, 3100.00),  -- ISR
(2, 3, 4, 525.00);   -- IMSS

-- 12. Usuarios del Sistema
INSERT INTO usuarios (id_empresa, id_empleado, correo, password_hash, rol) VALUES
(1, 1, 'admin.rh@nexosagro.com', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQOEg6Lruj3vjPGga31lW', 'ADMIN_EMPRESA'),
(1, 2, 'mariana.lopez@nexosagro.com', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQOEg6Lruj3vjPGga31lW', 'EMPLEADO'),
(2, 4, 'sofia.ramirez@tecnomorelia.com', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQOEg6Lruj3vjPGga31lW', 'CONTADOR');
