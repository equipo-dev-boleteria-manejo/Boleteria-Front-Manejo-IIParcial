# ==============================================================================
# SISTEMA DE BOLETERÍA INTERPROVINCIAL - BASE DE DATOS SUPABASE POSTGRESQL
# PROYECTO SEGUNDO PARCIAL - MANEJO Y CONFIGURACIÓN DEL SOFTWARE
# ==============================================================================

-- 1. TABLA COOPERATIVAS (Identidad y Branding Configurable)
CREATE TABLE IF NOT EXISTS "Cooperativas" (
    "Id" SERIAL PRIMARY KEY,
    "Nombre" VARCHAR(150) NOT NULL UNIQUE,
    "Ruc" VARCHAR(13) NOT NULL UNIQUE,
    "LogoUrl" TEXT,
    "ColorPrimario" VARCHAR(20) DEFAULT '#1e40af',
    "ColorSecundario" VARCHAR(20) DEFAULT '#3b82f6',
    "RedesSociales" JSONB DEFAULT '{}'::jsonb,
    "TelefonoSoporte" VARCHAR(20),
    "Email" VARCHAR(100),
    "Estado" VARCHAR(20) DEFAULT 'Activa' CHECK ("Estado" IN ('Activa', 'Inactiva')),
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABLA USUARIOS (Roles y Gobernanza de Acceso)
CREATE TABLE IF NOT EXISTS "Usuarios" (
    "Id" UUID PRIMARY KEY REFERENCES auth.users("id") ON DELETE CASCADE,
    "Email" VARCHAR(150) NOT NULL UNIQUE,
    "Cedula" VARCHAR(10) NOT NULL UNIQUE,
    "Nombres" VARCHAR(100) NOT NULL,
    "Apellidos" VARCHAR(100) NOT NULL,
    "Rol" VARCHAR(30) NOT NULL CHECK ("Rol" IN ('admin', 'encargado', 'oficinista', 'chofer', 'cliente')),
    "Activo" BOOLEAN DEFAULT TRUE,
    "CooperativaId" INT REFERENCES "Cooperativas"("Id") ON DELETE SET NULL,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 2.1 Roles operativos del PDF: ayudante y superadministrador.
-- La restricción embebida solo aplica al crear la tabla; esta migración
-- reemplaza cualquier CHECK anterior sobre "Rol" en bases ya existentes.
DO $$
DECLARE
    restriccion text;
BEGIN
    FOR restriccion IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public."Usuarios"'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) LIKE '%"Rol"%'
    LOOP
        EXECUTE format('ALTER TABLE public."Usuarios" DROP CONSTRAINT %I', restriccion);
    END LOOP;
END $$;

ALTER TABLE public."Usuarios"
    ADD CONSTRAINT "Usuarios_Rol_check"
    CHECK ("Rol" IN ('admin', 'superadmin', 'encargado', 'ayudante', 'oficinista', 'chofer', 'cliente'));

-- 3. TABLA BUSES (Gestión de Flota)
CREATE TABLE IF NOT EXISTS "Buses" (
    "Id" SERIAL PRIMARY KEY,
    "CooperativaId" INT NOT NULL REFERENCES "Cooperativas"("Id") ON DELETE CASCADE,
    "Numero" VARCHAR(20) NOT NULL,
    "Placa" VARCHAR(10) NOT NULL UNIQUE,
    "TotalAsientos" INT NOT NULL CHECK ("TotalAsientos" > 0),
    "MarcaChasis" VARCHAR(50),
    "MarcaCarroceria" VARCHAR(50),
    "Anio" INT,
    "FotoUrl" TEXT,
    "Estructura" VARCHAR(20) DEFAULT 'UnPiso' CHECK ("Estructura" IN ('UnPiso', 'DosPisos')),
    "Estado" VARCHAR(30) DEFAULT 'Activo' CHECK ("Estado" IN ('Activo', 'Inactivo', 'FueraDeServicio', 'Mantenimiento')),
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT "Uq_Bus_Numero_Coop" UNIQUE ("CooperativaId", "Numero")
);

-- 4. TABLA CONFIGURACION ASIENTOS & TIPOS
CREATE TABLE IF NOT EXISTS "SeatTypes" (
    "Id" SERIAL PRIMARY KEY,
    "Nombre" VARCHAR(50) NOT NULL UNIQUE,
    "ColorHex" VARCHAR(10) NOT NULL,
    "PrecioBase" NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    "Descripcion" TEXT,
    "Estado" BOOLEAN DEFAULT TRUE
);

INSERT INTO "SeatTypes" ("Nombre", "ColorHex", "PrecioBase", "Descripcion") VALUES
('Normal', '#3498db', 10.00, 'Asiento clásico estándar'),
('VIP', '#e74c3c', 15.00, 'Asiento VIP con reclinación superior'),
('Executivo', '#f39c12', 12.50, 'Asiento semi-cama ejecutivo')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS "Asientos" (
    "Id" SERIAL PRIMARY KEY,
    "BusId" INT NOT NULL REFERENCES "Buses"("Id") ON DELETE CASCADE,
    "NumeroAsiento" VARCHAR(10) NOT NULL,
    "Tipo" VARCHAR(30) DEFAULT 'Normal',
    "Fila" VARCHAR(5),
    "Columna" VARCHAR(5),
    "Piso" INT DEFAULT 1,
    "Disponible" BOOLEAN DEFAULT TRUE,
    CONSTRAINT "Uq_Asiento_Bus" UNIQUE ("BusId", "NumeroAsiento")
);

-- 5. TABLA FRECUENCIAS (Rutas Aprobadas por la ANT)
CREATE TABLE IF NOT EXISTS "Frecuencias" (
    "Id" SERIAL PRIMARY KEY,
    "CooperativaId" INT NOT NULL REFERENCES "Cooperativas"("Id") ON DELETE CASCADE,
    "CiudadOrigen" VARCHAR(100) NOT NULL,
    "CiudadDestino" VARCHAR(100) NOT NULL,
    "HoraSalida" TIME NOT NULL,
    "EsDirecto" BOOLEAN DEFAULT TRUE,
    "CodigoAnt" VARCHAR(50),
    "ResolucionAnt" VARCHAR(100),
    "IdentificadorFrecuencia" VARCHAR(50) NOT NULL,
    "DiasOperacion" TEXT[] DEFAULT ARRAY['Lunes','Martes','Miercoles','Jueves','Viernes','Sabado','Domingo'],
    "Activa" BOOLEAN DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ParadasIntermedias" (
    "Id" SERIAL PRIMARY KEY,
    "FrecuenciaId" INT NOT NULL REFERENCES "Frecuencias"("Id") ON DELETE CASCADE,
    "Ciudad" VARCHAR(100) NOT NULL,
    "Orden" INT NOT NULL,
    "MinutosDesdeOrigen" INT NOT NULL,
    "PermiteVenta" BOOLEAN DEFAULT TRUE,
    "CostoProporcional" NUMERIC(10,2) DEFAULT 0.00
);

-- 6. TABLA HOJAS DE RUTA Y RUTAS ACTIVAS
CREATE TABLE IF NOT EXISTS "HojasRuta" (
    "Id" SERIAL PRIMARY KEY,
    "UsuarioCreadorId" UUID REFERENCES "Usuarios"("Id"),
    "Fecha" DATE NOT NULL,
    "Estado" VARCHAR(30) DEFAULT 'Borrador' CHECK ("Estado" IN ('Borrador', 'Emitida', 'Cerrada')),
    "TipoGeneracion" VARCHAR(20) DEFAULT 'Manual',
    "Observaciones" TEXT,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "Rutas" (
    "Id" SERIAL PRIMARY KEY,
    "FrecuenciaId" INT NOT NULL REFERENCES "Frecuencias"("Id"),
    "BusId" INT NOT NULL REFERENCES "Buses"("Id"),
    "ChoferId" UUID REFERENCES "Usuarios"("Id"),
    "HojaRutaId" INT REFERENCES "HojasRuta"("Id") ON DELETE SET NULL,
    "Fecha" DATE NOT NULL,
    "HoraSalida" TIME,
    "HoraLlegada" TIME,
    "Estado" VARCHAR(30) DEFAULT 'Programada' CHECK ("Estado" IN ('Programada', 'EnCurso', 'Finalizada', 'Cancelada')),
    "EsDirecta" BOOLEAN DEFAULT TRUE,
    "ObservacionChofer" TEXT,
    "TiempoViajeMinutos" INT,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TABLA VENTAS Y BOLETOS
CREATE TABLE IF NOT EXISTS "Ventas" (
    "Id" SERIAL PRIMARY KEY,
    "UsuarioVendedorId" UUID REFERENCES "Usuarios"("Id"),
    "RutaId" INT NOT NULL REFERENCES "Rutas"("Id"),
    "CiudadOrigenVenta" VARCHAR(100) NOT NULL,
    "CiudadDestinoVenta" VARCHAR(100) NOT NULL,
    "Total" NUMERIC(10,2) NOT NULL,
    "Estado" VARCHAR(30) DEFAULT 'Pendiente' CHECK ("Estado" IN ('Pendiente', 'AprobadaPago', 'Cancelada')),
    "MetodoPago" VARCHAR(30) NOT NULL CHECK ("MetodoPago" IN ('Efectivo', 'Transferencia', 'Deposito', 'Tarjeta')),
    "ComprobanteUrl" TEXT,
    "StripePaymentIntentId" TEXT,
    "AprobadoPorId" UUID REFERENCES "Usuarios"("Id"),
    "FechaVenta" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "Boletos" (
    "Id" SERIAL PRIMARY KEY,
    "VentaId" INT NOT NULL REFERENCES "Ventas"("Id") ON DELETE CASCADE,
    "RutaId" INT NOT NULL REFERENCES "Rutas"("Id"),
    "AsientoId" INT NOT NULL REFERENCES "Asientos"("Id"),
    "CedulaPasajero" VARCHAR(10) NOT NULL,
    "NombresPasajero" VARCHAR(100) NOT NULL,
    "ApellidosPasajero" VARCHAR(100) NOT NULL,
    "FechaNacimiento" DATE,
    "TipoPasajero" VARCHAR(30) DEFAULT 'General' CHECK ("TipoPasajero" IN ('General', 'TerceraEdad', 'Discapacitado', 'MenorEdad')),
    "EsMenor" BOOLEAN DEFAULT FALSE,
    "EsDiscapacitado" BOOLEAN DEFAULT FALSE,
    "EsTerceraEdad" BOOLEAN DEFAULT FALSE,
    "DescuentoAplicado" NUMERIC(5,4) DEFAULT 0,
    "Estado" VARCHAR(30) DEFAULT 'Reservado' CHECK ("Estado" IN ('Reservado', 'Proceso de validación', 'Aprobado', 'Emitido', 'Cancelado', 'Abordado', 'NoAbordo')),
    "CodigoQr" TEXT,
    "CodigoBarras" TEXT,
    "PrecioFinal" NUMERIC(10,2) NOT NULL,
    "SubRutaOrigen" VARCHAR(100),
    "SubRutaDestino" VARCHAR(100),
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Un asiento solo puede tener un boleto activo por ruta. Los boletos cancelados
-- liberan el asiento y quedan fuera del índice parcial.
CREATE UNIQUE INDEX IF NOT EXISTS "Uq_Boleto_Ruta_Asiento_Activo"
    ON "Boletos" ("RutaId", "AsientoId")
    WHERE "Estado" <> 'Cancelado';

CREATE TABLE IF NOT EXISTS "ValidacionesBoleto" (
    "Id" SERIAL PRIMARY KEY,
    "BoletoId" INT NOT NULL REFERENCES "Boletos"("Id"),
    "ChoferId" UUID NOT NULL REFERENCES "Usuarios"("Id"),
    "FechaValidacion" TIMESTAMPTZ DEFAULT NOW(),
    "Resultado" VARCHAR(20) NOT NULL CHECK ("Resultado" IN ('Valido', 'Invalido', 'Duplicado')),
    "Dispositivo" TEXT
);

-- 8. TABLA CAMBIOS (Gestión de Configuración y Comité CCB - ITIL 4 / IEEE 828)
CREATE TABLE IF NOT EXISTS "Cambios" (
    "Id" SERIAL PRIMARY KEY,
    "Titulo" VARCHAR(200) NOT NULL,
    "Descripcion" TEXT NOT NULL,
    "TipoCambio" VARCHAR(30) NOT NULL CHECK ("TipoCambio" IN ('Normal', 'Estandar', 'Emergencia')),
    "Prioridad" VARCHAR(20) NOT NULL CHECK ("Prioridad" IN ('Baja', 'Media', 'Alta', 'Critica')),
    "Estado" VARCHAR(30) DEFAULT 'Solicitado' CHECK ("Estado" IN ('Solicitado', 'EnEvaluacion', 'Aprobado', 'Rechazado', 'EnDesarrollo', 'Implementado')),
    "SolicitadoPor" VARCHAR(100) NOT NULL,
    "AprobadoPorCCB" VARCHAR(100),
    "FechaSolicitud" TIMESTAMPTZ DEFAULT NOW(),
    "FechaAprobacion" TIMESTAMPTZ,
    "FechaImplementacion" TIMESTAMPTZ,
    "GithubIssueUrl" TEXT,
    "ImpactoEstimado" TEXT
);

-- 9. TABLA AUDITORIA (Trazabilidad y Seguridad)
CREATE TABLE IF NOT EXISTS "Auditoria" (
    "Id" SERIAL PRIMARY KEY,
    "Accion" VARCHAR(100) NOT NULL,
    "UsuarioId" UUID REFERENCES "Usuarios"("Id") ON DELETE SET NULL,
    "EntidadAfectada" VARCHAR(100),
    "EntidadId" VARCHAR(100),
    "Detalle" TEXT,
    "Resultado" VARCHAR(30) DEFAULT 'Exito' CHECK ("Resultado" IN ('Exito', 'Fallo', 'Advertencia')),
    "Fecha" TIMESTAMPTZ DEFAULT NOW()
);

-- 10. CONFIGURACIÓN DE STORAGE BUCKETS (Públicos para la app)
-- Nota: En Supabase Storage, crear los buckets: 'comprobantes', 'logos', 'buses'
INSERT INTO storage.buckets (id, name, public)
VALUES 
    ('comprobantes', 'comprobantes', true),
    ('logos', 'logos', true),
    ('buses', 'buses', true)
ON CONFLICT (id) DO NOTHING;

-- 10. MIGRACIONES IDEMPOTENTES (bases creadas con versiones anteriores)
ALTER TABLE "Ventas"
    ADD COLUMN IF NOT EXISTS "StripePaymentIntentId" TEXT;

ALTER TABLE "Boletos"
    ADD COLUMN IF NOT EXISTS "FechaNacimiento" DATE,
    ADD COLUMN IF NOT EXISTS "EsMenor" BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS "EsDiscapacitado" BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS "EsTerceraEdad" BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS "DescuentoAplicado" NUMERIC(5,4) DEFAULT 0;

-- Ampliar el catálogo de métodos de pago sin perder datos existentes.
ALTER TABLE "Ventas" DROP CONSTRAINT IF EXISTS "Ventas_MetodoPago_check";
ALTER TABLE "Ventas"
    ADD CONSTRAINT "Ventas_MetodoPago_check"
    CHECK ("MetodoPago" IN ('Efectivo', 'Transferencia', 'Deposito', 'Tarjeta'));

CREATE UNIQUE INDEX IF NOT EXISTS "Uq_Boleto_Ruta_Asiento_Activo"
    ON "Boletos" ("RutaId", "AsientoId")
    WHERE "Estado" <> 'Cancelado';

CREATE UNIQUE INDEX IF NOT EXISTS "Uq_Venta_Stripe_PaymentIntent"
    ON "Ventas" ("StripePaymentIntentId")
    WHERE "StripePaymentIntentId" IS NOT NULL;


-- ==============================================================================
-- 11. MIGRACIÓN OPERATIVA (catálogos, white-label, plantillas, grupos y hojas)
-- ==============================================================================
-- Esta sección es idempotente: puede ejecutarse sobre una base creada con el
-- esquema original o sobre una base que ya haya aplicado parte de la migración.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 11.1 Datos institucionales de la cooperativa (white-label)
ALTER TABLE "Cooperativas"
    ADD COLUMN IF NOT EXISTS "Direccion" VARCHAR(250),
    ADD COLUMN IF NOT EXISTS "Telefono" VARCHAR(20);

UPDATE "Cooperativas"
   SET "Telefono" = "TelefonoSoporte"
 WHERE "Telefono" IS NULL AND "TelefonoSoporte" IS NOT NULL;

UPDATE "Cooperativas"
   SET "ColorPrimario" = '#1e40af'
 WHERE "ColorPrimario" IS NULL;

UPDATE "Cooperativas"
   SET "ColorSecundario" = '#3b82f6'
 WHERE "ColorSecundario" IS NULL;

-- El usuario principal de cada cooperativa se crea en Supabase Auth; aquí solo
-- se conserva la relación de pertenencia ya existente en "Usuarios".

-- 11.2 Catálogos globales: marcas de chasis y carrocería
CREATE TABLE IF NOT EXISTS "MarcasChasis" (
    "Id" SERIAL PRIMARY KEY,
    "Nombre" VARCHAR(100) NOT NULL,
    "Estado" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "MarcasCarroceria" (
    "Id" SERIAL PRIMARY KEY,
    "Nombre" VARCHAR(100) NOT NULL,
    "Estado" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 11.3 Catálogos globales: provincias y cantones del Ecuador
CREATE TABLE IF NOT EXISTS "Provincias" (
    "Id" VARCHAR(60) PRIMARY KEY,
    "Nombre" VARCHAR(100) NOT NULL,
    "Estado" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "Cantones" (
    "Id" SERIAL PRIMARY KEY,
    "ProvinciaId" VARCHAR(60) NOT NULL REFERENCES "Provincias"("Id") ON DELETE CASCADE,
    "Nombre" VARCHAR(120) NOT NULL,
    "Estado" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 11.4 Grupos operativos (un bus y una frecuencia pertenecen a un solo grupo)
CREATE TABLE IF NOT EXISTS "GruposBuses" (
    "Id" SERIAL PRIMARY KEY,
    "CooperativaId" INT NOT NULL REFERENCES "Cooperativas"("Id") ON DELETE CASCADE,
    "Nombre" VARCHAR(120) NOT NULL,
    "Descripcion" TEXT,
    "Color" VARCHAR(20) DEFAULT '#0ea5e9',
    "Estado" VARCHAR(20) NOT NULL DEFAULT 'Activo' CHECK ("Estado" IN ('Activo', 'Inactivo')),
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 11.5 Tipos de asiento con recargo porcentual (Normal es referencia fija)
ALTER TABLE "SeatTypes"
    ADD COLUMN IF NOT EXISTS "RecargoPorcentaje" NUMERIC(5,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "Bloqueado" BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE "SeatTypes"
   SET "RecargoPorcentaje" = 0,
       "Bloqueado" = TRUE,
       "Estado" = TRUE
 WHERE LOWER("Nombre") = 'normal';

INSERT INTO "SeatTypes" ("Nombre", "ColorHex", "PrecioBase", "Descripcion", "RecargoPorcentaje", "Bloqueado")
VALUES
    ('Normal', '#3498db', 0.00, 'Asiento estándar. Tarifa base de la frecuencia.', 0, TRUE),
    ('VIP', '#e74c3c', 0.00, 'Mayor reclinación y espacio. Recargo del 30 %.', 30, FALSE),
    ('Ejecutivo', '#f39c12', 0.00, 'Servicio semi-cama. Recargo del 15 %.', 15, FALSE),
    ('Estudiantil', '#10b981', 0.00, 'Tarifa preferencial para estudiantes.', 10, FALSE)
ON CONFLICT ("Nombre") DO UPDATE
   SET "ColorHex" = EXCLUDED."ColorHex",
       "Descripcion" = EXCLUDED."Descripcion",
       "RecargoPorcentaje" = EXCLUDED."RecargoPorcentaje",
       "Bloqueado" = EXCLUDED."Bloqueado",
       "Estado" = TRUE;

-- 11.6 Plantillas visuales de asientos (JSON con fila, columna, piso y tipo)
CREATE TABLE IF NOT EXISTS "PlantillasAsientos" (
    "Id" SERIAL PRIMARY KEY,
    "CooperativaId" INT NOT NULL REFERENCES "Cooperativas"("Id") ON DELETE CASCADE,
    "Nombre" VARCHAR(120) NOT NULL,
    "Filas" INT NOT NULL CHECK ("Filas" > 0),
    "Columnas" INT NOT NULL CHECK ("Columnas" > 0),
    "Pisos" INT NOT NULL CHECK ("Pisos" IN (1, 2)),
    "Celdas" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- 11.7 Buses: grupo obligatorio en el formulario, plantilla y dueño opcionales
ALTER TABLE "Buses"
    ADD COLUMN IF NOT EXISTS "GrupoId" INT REFERENCES "GruposBuses"("Id") ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS "Propietario" VARCHAR(150),
    ADD COLUMN IF NOT EXISTS "PlantillaId" INT REFERENCES "PlantillasAsientos"("Id") ON DELETE SET NULL;

-- 11.8 Frecuencias: ubicación normalizada, grupo, paradas y tarifa base
ALTER TABLE "Frecuencias"
    ADD COLUMN IF NOT EXISTS "GrupoId" INT REFERENCES "GruposBuses"("Id") ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS "ProvinciaOrigen" VARCHAR(100),
    ADD COLUMN IF NOT EXISTS "CantonOrigen" VARCHAR(120),
    ADD COLUMN IF NOT EXISTS "ProvinciaDestino" VARCHAR(100),
    ADD COLUMN IF NOT EXISTS "CantonDestino" VARCHAR(120),
    ADD COLUMN IF NOT EXISTS "Paradas" JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS "TarifaBase" NUMERIC(10,2) NOT NULL DEFAULT 0;

-- El código de frecuencia deja de ser digitado por el usuario: se genera
-- internamente. La columna se conserva por compatibilidad con datos antiguos.
ALTER TABLE "Frecuencias"
    ALTER COLUMN "IdentificadorFrecuencia" SET DEFAULT ('FREC-' || replace(gen_random_uuid()::text, '-', ''));
ALTER TABLE "Frecuencias" ALTER COLUMN "CiudadOrigen" DROP NOT NULL;
ALTER TABLE "Frecuencias" ALTER COLUMN "CiudadDestino" DROP NOT NULL;

UPDATE "Frecuencias"
   SET "CiudadOrigen" = "CantonOrigen"
 WHERE "CiudadOrigen" IS NULL AND "CantonOrigen" IS NOT NULL;

UPDATE "Frecuencias"
   SET "CiudadDestino" = "CantonDestino"
 WHERE "CiudadDestino" IS NULL AND "CantonDestino" IS NOT NULL;

ALTER TABLE "ParadasIntermedias"
    ADD COLUMN IF NOT EXISTS "Provincia" VARCHAR(100),
    ALTER COLUMN "MinutosDesdeOrigen" SET DEFAULT 0;

-- 11.9 Hojas de ruta automatizadas (matriz frecuencia × fecha)
CREATE TABLE IF NOT EXISTS "HojasRutaAutomatizadas" (
    "Id" SERIAL PRIMARY KEY,
    "CooperativaId" INT NOT NULL REFERENCES "Cooperativas"("Id") ON DELETE CASCADE,
    "GrupoId" INT NOT NULL REFERENCES "GruposBuses"("Id") ON DELETE CASCADE,
    "FechaInicio" DATE NOT NULL,
    "Dias" INT NOT NULL CHECK ("Dias" > 0),
    "Estado" VARCHAR(20) NOT NULL DEFAULT 'Borrador' CHECK ("Estado" IN ('Borrador', 'Guardada', 'Publicada')),
    "CreadaPor" TEXT NOT NULL DEFAULT '',
    "CreatedAt" TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "CeldasHojaRuta" (
    "Id" SERIAL PRIMARY KEY,
    "HojaRutaId" INT NOT NULL REFERENCES "HojasRutaAutomatizadas"("Id") ON DELETE CASCADE,
    "FrecuenciaId" INT NOT NULL REFERENCES "Frecuencias"("Id") ON DELETE CASCADE,
    "Fecha" DATE NOT NULL,
    "BusId" INT REFERENCES "Buses"("Id") ON DELETE SET NULL,
    "Manual" BOOLEAN NOT NULL DEFAULT FALSE,
    "Descanso" BOOLEAN NOT NULL DEFAULT FALSE,
    "Iniciada" BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT "Uq_Celda_Hoja_Frecuencia_Fecha" UNIQUE ("HojaRutaId", "FrecuenciaId", "Fecha")
);

-- Un bus no puede cubrir dos frecuencias el mismo día.
CREATE UNIQUE INDEX IF NOT EXISTS "Uq_Celda_Bus_Fecha"
    ON "CeldasHojaRuta" ("BusId", "Fecha")
    WHERE "BusId" IS NOT NULL;

-- 11.10 Restricciones adicionales aplicadas de forma idempotente
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Uq_Marca_Chasis_Nombre') THEN
        ALTER TABLE "MarcasChasis" ADD CONSTRAINT "Uq_Marca_Chasis_Nombre" UNIQUE ("Nombre");
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Uq_Marca_Carroceria_Nombre') THEN
        ALTER TABLE "MarcasCarroceria" ADD CONSTRAINT "Uq_Marca_Carroceria_Nombre" UNIQUE ("Nombre");
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Uq_Canton_Provincia_Nombre') THEN
        ALTER TABLE "Cantones" ADD CONSTRAINT "Uq_Canton_Provincia_Nombre" UNIQUE ("ProvinciaId", "Nombre");
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Uq_Grupo_Coop_Nombre') THEN
        ALTER TABLE "GruposBuses" ADD CONSTRAINT "Uq_Grupo_Coop_Nombre" UNIQUE ("CooperativaId", "Nombre");
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Uq_Plantilla_Coop_Nombre') THEN
        ALTER TABLE "PlantillasAsientos" ADD CONSTRAINT "Uq_Plantilla_Coop_Nombre" UNIQUE ("CooperativaId", "Nombre");
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Uq_Bus_Grupo_Numero') THEN
        ALTER TABLE "Buses" ADD CONSTRAINT "Uq_Bus_Grupo_Numero" UNIQUE ("GrupoId", "Numero");
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Uq_Hoja_Grupo_FechaInicio') THEN
        ALTER TABLE "HojasRutaAutomatizadas" ADD CONSTRAINT "Uq_Hoja_Grupo_FechaInicio" UNIQUE ("GrupoId", "FechaInicio");
    END IF;
END
$$;

-- 11.11 Precarga de catálogos
INSERT INTO "MarcasChasis" ("Nombre") VALUES
    ('Mercedes-Benz'), ('Volvo'), ('Hino'), ('Scania'),
    ('Volkswagen'), ('Chevrolet'), ('Isuzu')
ON CONFLICT ("Nombre") DO NOTHING;

INSERT INTO "MarcasCarroceria" ("Nombre") VALUES
    ('Marcopolo'), ('Busscar'), ('King Long'), ('Yutong'),
    ('Higer'), ('Ayats'), ('Imce')
ON CONFLICT ("Nombre") DO NOTHING;

INSERT INTO "Provincias" ("Id", "Nombre", "Estado") VALUES
    ('azuay', 'Azuay', TRUE),
    ('bolivar', 'Bolívar', TRUE),
    ('canar', 'Cañar', TRUE),
    ('carchi', 'Carchi', TRUE),
    ('chimborazo', 'Chimborazo', TRUE),
    ('cotopaxi', 'Cotopaxi', TRUE),
    ('el-oro', 'El Oro', TRUE),
    ('esmeraldas', 'Esmeraldas', TRUE),
    ('galapagos', 'Galápagos', TRUE),
    ('guayas', 'Guayas', TRUE),
    ('imbabura', 'Imbabura', TRUE),
    ('loja', 'Loja', TRUE),
    ('los-rios', 'Los Ríos', TRUE),
    ('manabi', 'Manabí', TRUE),
    ('morona-santiago', 'Morona Santiago', TRUE),
    ('napo', 'Napo', TRUE),
    ('orellana', 'Orellana', TRUE),
    ('pastaza', 'Pastaza', TRUE),
    ('pichincha', 'Pichincha', TRUE),
    ('santa-elena', 'Santa Elena', TRUE),
    ('santo-domingo', 'Santo Domingo de los Tsáchilas', TRUE),
    ('sucumbios', 'Sucumbíos', TRUE),
    ('tungurahua', 'Tungurahua', TRUE),
    ('zamora-chinchipe', 'Zamora Chinchipe', TRUE)
ON CONFLICT ("Id") DO UPDATE
   SET "Nombre" = EXCLUDED."Nombre",
       "Estado" = TRUE;

INSERT INTO "Cantones" ("ProvinciaId", "Nombre", "Estado") VALUES
    ('azuay', 'Cuenca', TRUE),
    ('azuay', 'Girón', TRUE),
    ('azuay', 'Gualaceo', TRUE),
    ('azuay', 'Nabón', TRUE),
    ('azuay', 'Paute', TRUE),
    ('azuay', 'Pucará', TRUE),
    ('azuay', 'San Fernando', TRUE),
    ('azuay', 'Santa Isabel', TRUE),
    ('azuay', 'Sevilla de Oro', TRUE),
    ('azuay', 'Sigsig', TRUE),
    ('azuay', 'Oña', TRUE),
    ('azuay', 'Chordeleg', TRUE),
    ('azuay', 'El Pan', TRUE),
    ('azuay', 'Guachapala', TRUE),
    ('azuay', 'Camilo Ponce Enríquez', TRUE),
    ('bolivar', 'Guaranda', TRUE),
    ('bolivar', 'Chillanes', TRUE),
    ('bolivar', 'Chimbo', TRUE),
    ('bolivar', 'Echeandía', TRUE),
    ('bolivar', 'San Miguel', TRUE),
    ('bolivar', 'Caluma', TRUE),
    ('bolivar', 'Las Naves', TRUE),
    ('canar', 'Azogues', TRUE),
    ('canar', 'Biblián', TRUE),
    ('canar', 'Cañar', TRUE),
    ('canar', 'La Troncal', TRUE),
    ('canar', 'El Tambo', TRUE),
    ('canar', 'Suscal', TRUE),
    ('canar', 'Deleg', TRUE),
    ('carchi', 'Tulcán', TRUE),
    ('carchi', 'Bolívar', TRUE),
    ('carchi', 'Espejo', TRUE),
    ('carchi', 'Mira', TRUE),
    ('carchi', 'Montúfar', TRUE),
    ('carchi', 'San Pedro de Huaca', TRUE),
    ('chimborazo', 'Riobamba', TRUE),
    ('chimborazo', 'Alausí', TRUE),
    ('chimborazo', 'Colta', TRUE),
    ('chimborazo', 'Chambo', TRUE),
    ('chimborazo', 'Chunchi', TRUE),
    ('chimborazo', 'Guamote', TRUE),
    ('chimborazo', 'Guano', TRUE),
    ('chimborazo', 'Pallatanga', TRUE),
    ('chimborazo', 'Penipe', TRUE),
    ('chimborazo', 'Cumandá', TRUE),
    ('cotopaxi', 'Latacunga', TRUE),
    ('cotopaxi', 'La Maná', TRUE),
    ('cotopaxi', 'Pangua', TRUE),
    ('cotopaxi', 'Pujilí', TRUE),
    ('cotopaxi', 'Salcedo', TRUE),
    ('cotopaxi', 'Saquisilí', TRUE),
    ('cotopaxi', 'Sigchos', TRUE),
    ('el-oro', 'Machala', TRUE),
    ('el-oro', 'Arenillas', TRUE),
    ('el-oro', 'Atahualpa', TRUE),
    ('el-oro', 'Balsas', TRUE),
    ('el-oro', 'Chilla', TRUE),
    ('el-oro', 'El Guabo', TRUE),
    ('el-oro', 'Huaquillas', TRUE),
    ('el-oro', 'Las Lajas', TRUE),
    ('el-oro', 'Marcabelí', TRUE),
    ('el-oro', 'Pasaje', TRUE),
    ('el-oro', 'Piñas', TRUE),
    ('el-oro', 'Portovelo', TRUE),
    ('el-oro', 'Santa Rosa', TRUE),
    ('el-oro', 'Zaruma', TRUE),
    ('esmeraldas', 'Esmeraldas', TRUE),
    ('esmeraldas', 'Atacames', TRUE),
    ('esmeraldas', 'Eloy Alfaro', TRUE),
    ('esmeraldas', 'Muisne', TRUE),
    ('esmeraldas', 'Quinindé', TRUE),
    ('esmeraldas', 'Rioverde', TRUE),
    ('esmeraldas', 'San Lorenzo', TRUE),
    ('galapagos', 'San Cristóbal', TRUE),
    ('galapagos', 'Isabela', TRUE),
    ('galapagos', 'Santa Cruz', TRUE),
    ('guayas', 'Guayaquil', TRUE),
    ('guayas', 'Alfredo Baquerizo Moreno', TRUE),
    ('guayas', 'Balao', TRUE),
    ('guayas', 'Balzar', TRUE),
    ('guayas', 'Colimes', TRUE),
    ('guayas', 'Coronel Marcelino Maridueña', TRUE),
    ('guayas', 'Daule', TRUE),
    ('guayas', 'Durán', TRUE),
    ('guayas', 'El Empalme', TRUE),
    ('guayas', 'El Triunfo', TRUE),
    ('guayas', 'General Antonio Elizalde', TRUE),
    ('guayas', 'Isidro Ayora', TRUE),
    ('guayas', 'Lomas de Sargentillo', TRUE),
    ('guayas', 'Milagro', TRUE),
    ('guayas', 'Naranjal', TRUE),
    ('guayas', 'Naranjito', TRUE),
    ('guayas', 'Nobol', TRUE),
    ('guayas', 'Palestina', TRUE),
    ('guayas', 'Pedro Carbo', TRUE),
    ('guayas', 'Playas', TRUE),
    ('guayas', 'Salitre', TRUE),
    ('guayas', 'Samborondón', TRUE),
    ('guayas', 'Santa Lucía', TRUE),
    ('guayas', 'Simón Bolívar', TRUE),
    ('guayas', 'Yaguachi', TRUE),
    ('guayas', 'Jujan', TRUE),
    ('imbabura', 'Ibarra', TRUE),
    ('imbabura', 'Antonio Ante', TRUE),
    ('imbabura', 'Cotacachi', TRUE),
    ('imbabura', 'Otavalo', TRUE),
    ('imbabura', 'Pimampiro', TRUE),
    ('imbabura', 'San Miguel de Urcuquí', TRUE),
    ('loja', 'Loja', TRUE),
    ('loja', 'Calvas', TRUE),
    ('loja', 'Catamayo', TRUE),
    ('loja', 'Celica', TRUE),
    ('loja', 'Chaguarpamba', TRUE),
    ('loja', 'Espíndola', TRUE),
    ('loja', 'Gonzanamá', TRUE),
    ('loja', 'Macará', TRUE),
    ('loja', 'Paltas', TRUE),
    ('loja', 'Pindal', TRUE),
    ('loja', 'Puyango', TRUE),
    ('loja', 'Quilanga', TRUE),
    ('loja', 'Saraguro', TRUE),
    ('loja', 'Sozoranga', TRUE),
    ('loja', 'Zapotillo', TRUE),
    ('loja', 'Olmedo', TRUE),
    ('los-rios', 'Babahoyo', TRUE),
    ('los-rios', 'Buena Fe', TRUE),
    ('los-rios', 'Mocache', TRUE),
    ('los-rios', 'Montalvo', TRUE),
    ('los-rios', 'Palenque', TRUE),
    ('los-rios', 'Pueblo Viejo', TRUE),
    ('los-rios', 'Quevedo', TRUE),
    ('los-rios', 'Quinsaloma', TRUE),
    ('los-rios', 'Urdaneta', TRUE),
    ('los-rios', 'Valencia', TRUE),
    ('los-rios', 'Ventanas', TRUE),
    ('los-rios', 'Vinces', TRUE),
    ('manabi', 'Portoviejo', TRUE),
    ('manabi', 'Bolívar', TRUE),
    ('manabi', 'Chone', TRUE),
    ('manabi', 'El Carmen', TRUE),
    ('manabi', 'Flavio Alfaro', TRUE),
    ('manabi', 'Jama', TRUE),
    ('manabi', 'Jaramijó', TRUE),
    ('manabi', 'Jipijapa', TRUE),
    ('manabi', 'Junín', TRUE),
    ('manabi', 'Manta', TRUE),
    ('manabi', 'Montecristi', TRUE),
    ('manabi', 'Olmedo', TRUE),
    ('manabi', 'Paján', TRUE),
    ('manabi', 'Pedernales', TRUE),
    ('manabi', 'Pichincha', TRUE),
    ('manabi', 'Puerto López', TRUE),
    ('manabi', 'Rocafuerte', TRUE),
    ('manabi', 'San Vicente', TRUE),
    ('manabi', 'Santa Ana', TRUE),
    ('manabi', 'Sucre', TRUE),
    ('manabi', 'Tosagua', TRUE),
    ('manabi', 'Veinticuatro de Mayo', TRUE),
    ('morona-santiago', 'Macas', TRUE),
    ('morona-santiago', 'Gualaquiza', TRUE),
    ('morona-santiago', 'Huamboya', TRUE),
    ('morona-santiago', 'Limón Indanza', TRUE),
    ('morona-santiago', 'Logroño', TRUE),
    ('morona-santiago', 'Morona', TRUE),
    ('morona-santiago', 'Pablo Sexto', TRUE),
    ('morona-santiago', 'Palora', TRUE),
    ('morona-santiago', 'San Juan Bosco', TRUE),
    ('morona-santiago', 'Santiago de Méndez', TRUE),
    ('morona-santiago', 'Sucúa', TRUE),
    ('morona-santiago', 'Taisha', TRUE),
    ('morona-santiago', 'Tiwintza', TRUE),
    ('napo', 'Tena', TRUE),
    ('napo', 'Archidona', TRUE),
    ('napo', 'El Chaco', TRUE),
    ('napo', 'Quijos', TRUE),
    ('napo', 'Carlos Julio Arosemena Tola', TRUE),
    ('orellana', 'Francisco de Orellana', TRUE),
    ('orellana', 'Aguarico', TRUE),
    ('orellana', 'La Joya de los Sachas', TRUE),
    ('orellana', 'Loreto', TRUE),
    ('pastaza', 'Puyo', TRUE),
    ('pastaza', 'Aragón', TRUE),
    ('pastaza', 'Mera', TRUE),
    ('pastaza', 'Santa Clara', TRUE),
    ('pichincha', 'Quito', TRUE),
    ('pichincha', 'Cayambe', TRUE),
    ('pichincha', 'Mejía', TRUE),
    ('pichincha', 'Pedro Moncayo', TRUE),
    ('pichincha', 'Rumiñahui', TRUE),
    ('pichincha', 'San Miguel de los Bancos', TRUE),
    ('pichincha', 'Pedro Vicente Maldonado', TRUE),
    ('pichincha', 'Puerto Quito', TRUE),
    ('santa-elena', 'Santa Elena', TRUE),
    ('santa-elena', 'La Libertad', TRUE),
    ('santa-elena', 'Salinas', TRUE),
    ('santo-domingo', 'Santo Domingo', TRUE),
    ('santo-domingo', 'La Concordia', TRUE),
    ('sucumbios', 'Nueva Loja', TRUE),
    ('sucumbios', 'Cascales', TRUE),
    ('sucumbios', 'Cuyabeno', TRUE),
    ('sucumbios', 'Gonzalo Pizarro', TRUE),
    ('sucumbios', 'Putumayo', TRUE),
    ('sucumbios', 'Sucumbíos', TRUE),
    ('tungurahua', 'Ambato', TRUE),
    ('tungurahua', 'Baños de Agua Santa', TRUE),
    ('tungurahua', 'Cevallos', TRUE),
    ('tungurahua', 'Mocha', TRUE),
    ('tungurahua', 'Patate', TRUE),
    ('tungurahua', 'Quero', TRUE),
    ('tungurahua', 'San Pedro de Pelileo', TRUE),
    ('tungurahua', 'Santiago de Píllaro', TRUE),
    ('tungurahua', 'Tisaleo', TRUE),
    ('zamora-chinchipe', 'Zamora', TRUE),
    ('zamora-chinchipe', 'Chinchipe', TRUE),
    ('zamora-chinchipe', 'Nangaritza', TRUE),
    ('zamora-chinchipe', 'Yacuambi', TRUE),
    ('zamora-chinchipe', 'Yantzaza', TRUE),
    ('zamora-chinchipe', 'El Pangui', TRUE),
    ('zamora-chinchipe', 'Centinela del Cóndor', TRUE),
    ('zamora-chinchipe', 'Palanda', TRUE),
    ('zamora-chinchipe', 'Paquisha', TRUE)
ON CONFLICT ("ProvinciaId", "Nombre") DO UPDATE
   SET "Estado" = TRUE;
