/**
 * operacionStore.ts - Estado operativo compartido (multi-cooperativa).
 *
 * Concentra los catálogos globales, la configuración white-label, los grupos
 * de buses, las plantillas de asientos, las frecuencias operativas y las
 * hojas de ruta automatizadas. Se persiste en localStorage para que la demo
 * funcione sin backend y pueda migrarse luego a las tablas de Supabase
 * definidas en supabase/schema.sql.
 */

import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { PROVINCIAS_ECUADOR } from '../../Domain/Data/ecuador'
import type {
  BusOperativo,
  CantonOperativo,
  CeldaHojaRuta,
  CeldaPlantilla,
  CooperativaOperativa,
  DescansoHojaRuta,
  EstadoHojaAutomatizada,
  FrecuenciaOperativa,
  GrupoBus,
  HojaRutaAutomatizada,
  IncidenteHojaRuta,
  MarcaCatalogo,
  TipoIncidenteHoja,
  PlantillaAsiento,
  ProvinciaOperativa,
  TipoAsientoOperativo,
  TipoCeldaPlantilla,
  UsuarioOperativo,
} from '../../Domain/Entities/Operacion'
import { COLORES_GRUPO, DIAS_OPERACION } from '../../Domain/Entities/Operacion'

const STORAGE_KEY = 'boleteria_operacion_v1'
const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado']

/** Única cooperativa disponible por ahora; debe coincidir con scripts/seed-test-data.mjs. */
export const COOPERATIVA_DEMO = {
  nombre: 'Cooperativa Demo Boletería',
  ruc: '1799999999001',
  telefono: '0999999999',
  direccion: '',
  email: 'soporte@boleteria-demo.com',
  logoUrl: '',
  colorPrimario: '#1e40af',
  colorSecundario: '#3b82f6',
} as const

const COOPERATIVAS_LEGACY = ['Cooperativa Interandina', 'Cooperativa Costanera']

export interface ClienteDemo {
  cedula: string
  nombres: string
  apellidos: string
  email: string
  telefono: string
}

export interface DatosIncidenteHoja {
  hojaId?: number
  fecha: string
  frecuenciaId?: number | null
  busAfectadoId?: number | null
  busReemplazoId?: number | null
  tipo?: TipoIncidenteHoja
  motivo?: string
  registradoPor?: string
}

function idIncidente(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `inc-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
}

interface EstadoPersistido {
  cooperativas: CooperativaOperativa[]
  grupos: GrupoBus[]
  marcasChasis: MarcaCatalogo[]
  marcasCarroceria: MarcaCatalogo[]
  provincias: ProvinciaOperativa[]
  cantones: CantonOperativo[]
  tiposAsiento: TipoAsientoOperativo[]
  plantillas: PlantillaAsiento[]
  buses: BusOperativo[]
  frecuencias: FrecuenciaOperativa[]
  hojas: HojaRutaAutomatizada[]
  usuarios: UsuarioOperativo[]
  clientes: ClienteDemo[]
}

function hoyISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function sumarDias(fecha: string, dias: number): string {
  const base = new Date(`${fecha}T00:00:00`)
  base.setDate(base.getDate() + dias)
  return base.toISOString().slice(0, 10)
}

function nombreDia(fecha: string): string {
  const date = new Date(`${fecha}T00:00:00`)
  return DIAS_SEMANA[date.getDay()]
}

function crearCelda(
  fila: number,
  columna: number,
  piso: number,
  tipo: TipoCeldaPlantilla,
  tipoAsiento = 'Normal',
): CeldaPlantilla {
  return { fila, columna, piso, tipo, tipoAsiento }
}

/** Las gradas son asientos vendibles: solo cambia su presentación en la cabina. */
export function esAsientoPlantilla(celda: Pick<CeldaPlantilla, 'tipo'>): boolean {
  return celda.tipo === 'Asiento' || celda.tipo === 'Grada'
}

/**
 * Reasigna la numeración correlativa de piso → fila → columna.
 * Los números editados manualmente se conservan salvo que `forzar` sea true.
 */
export function renumerarAsientos(celdas: CeldaPlantilla[], forzar = false): CeldaPlantilla[] {
  const asientos = [...celdas]
    .filter(esAsientoPlantilla)
    .sort((a, b) => a.piso - b.piso || a.fila - b.fila || a.columna - b.columna)
  const manuales = forzar ? [] : asientos.filter((c) => c.numeroManual)
  const usados = new Set(manuales.map((c) => c.numero))
  let candidato = 1

  asientos.forEach((celda) => {
    if (forzar) delete celda.numeroManual
    if (celda.numeroManual && !forzar) return
    while (usados.has(candidato)) candidato += 1
    celda.numero = candidato
    candidato += 1
  })
  return celdas
}

/**
 * Genera una plantilla base realista:
 * - Pasillo central en todas las filas y pisos.
 * - Un solo asiento en la primera fila (junto al conductor).
 * - Baño en la parte trasera.
 * - Zona de puerta a mitad de cabineta, en ambos costados.
 * - Numeración correlativa de los asientos útiles.
 */
export interface OpcionesCeldasBase {
  bano?: boolean
  puertaAlMedio?: boolean
}

export function generarCeldasBase(
  filas: number,
  columnas: number,
  pisos: number,
  opciones: OpcionesCeldasBase = {},
): CeldaPlantilla[] {
  const { bano = true, puertaAlMedio = true } = opciones
  const celdas: CeldaPlantilla[] = []
  const columnaPasillo = Math.max(1, Math.ceil(columnas / 2))
  const filaPuerta = Math.max(2, Math.ceil(filas / 2))

  for (let piso = 1; piso <= pisos; piso += 1) {
    for (let fila = 1; fila <= filas; fila += 1) {
      for (let columna = 1; columna <= columnas; columna += 1) {
        const tipo: TipoCeldaPlantilla = columna === columnaPasillo ? 'Pasillo' : 'Asiento'
        celdas.push(crearCelda(fila, columna, piso, tipo))
      }
    }
  }

  const delPiso = (piso: number) => celdas.filter((c) => c.piso === piso)

  for (let piso = 1; piso <= pisos; piso += 1) {
    const celdasPiso = delPiso(piso)

    // Fila frontal: solo el asiento del conductor (columna 1).
    if (piso === 1) {
      celdasPiso
        .filter((c) => c.fila === 1 && c.columna > 1 && c.tipo !== 'Pasillo')
        .forEach((c) => (c.tipo = 'Vacio'))
    }

    // Baño trasero, respetando el pasillo.
    if (bano) {
      celdasPiso
        .filter((c) => c.fila === filas && esAsientoPlantilla(c))
        .slice(0, Math.max(1, Math.ceil(columnas / 2)))
        .forEach((c) => (c.tipo = 'Bano'))
    }

    // Zona de puerta movable: dos celdas enfrentadas a mitad de la cabina.
    if (puertaAlMedio) {
      ;[1, columnas].forEach((columna) => {
        const celda = celdasPiso.find((c) => c.fila === filaPuerta && c.columna === columna)
        if (celda) celda.tipo = 'Puerta'
      })
    }
  }

  return renumerarAsientos(celdas)
}

function contarAsientos(celdas: CeldaPlantilla[]): number {
  return celdas.filter(esAsientoPlantilla).length
}

/**
 * Plantillas globales reutilizables: `cooperativaId = 0` es el centinela de
 * catálogo base. No se clonan por cooperativa.
 */
export function crearPlantillasBase(): PlantillaAsiento[] {
  const createdAt = new Date().toISOString()
  return [
    {
      id: 1001,
      cooperativaId: 0,
      nombre: 'Sin baño',
      filas: 13,
      columnas: 4,
      pisos: 1,
      celdas: generarCeldasBase(13, 4, 1, { bano: false, puertaAlMedio: false }),
      createdAt,
    },
    {
      id: 1002,
      cooperativaId: 0,
      nombre: 'Con baño al fondo',
      filas: 13,
      columnas: 4,
      pisos: 1,
      celdas: generarCeldasBase(13, 4, 1, { bano: true, puertaAlMedio: false }),
      createdAt,
    },
    {
      id: 1003,
      cooperativaId: 0,
      nombre: 'Puerta al medio',
      filas: 13,
      columnas: 4,
      pisos: 1,
      celdas: generarCeldasBase(13, 4, 1, { bano: false, puertaAlMedio: true }),
      createdAt,
    },
  ]
}

function combinarPlantillasBase(
  guardadas: PlantillaAsiento[] | undefined,
  base: PlantillaAsiento[],
): PlantillaAsiento[] {
  const existentes = guardadas ?? base
  const ids = new Set(existentes.map((plantilla) => plantilla.id))
  const nombresBase = new Set(
    existentes
      .filter((plantilla) => plantilla.cooperativaId === 0)
      .map((plantilla) => nombreNormalizado(plantilla.nombre)),
  )
  return [
    ...existentes,
    ...crearPlantillasBase().filter(
      (plantilla) =>
        !ids.has(plantilla.id) && !nombresBase.has(nombreNormalizado(plantilla.nombre)),
    ),
  ]
}

function crearSemilla(): EstadoPersistido {
  const provincias: ProvinciaOperativa[] = PROVINCIAS_ECUADOR.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    estado: 'Activo',
  }))

  let cantonId = 1
  const cantones: CantonOperativo[] = PROVINCIAS_ECUADOR.flatMap((p) =>
    p.cantones.map((nombre) => ({
      id: cantonId++,
      provinciaId: p.id,
      nombre,
      estado: 'Activo' as const,
    })),
  )

  const cooperativas: CooperativaOperativa[] = [
    {
      id: 1,
      ...COOPERATIVA_DEMO,
      limitePublicidades: 0,
      estado: 'Activa',
      createdAt: new Date().toISOString(),
    },
  ]

  const grupos: GrupoBus[] = [
    {
      id: 1,
      cooperativaId: 1,
      nombre: 'Flota Interprovincial',
      descripcion: 'Unidades de dos pisos para rutas de largo recorrido.',
      color: COLORES_GRUPO[0],
      estado: 'Activo',
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      cooperativaId: 1,
      nombre: 'Flota Ejecutiva',
      descripcion: 'Servicio premium con asientos VIP y mayor confort.',
      color: COLORES_GRUPO[1],
      estado: 'Activo',
      createdAt: new Date().toISOString(),
    },
    {
      id: 3,
      cooperativaId: 1,
      nombre: 'Flota Regional',
      descripcion: 'Recorridos cortos y frecuencias de alta rotación.',
      color: COLORES_GRUPO[2],
      estado: 'Activo',
      createdAt: new Date().toISOString(),
    },
  ]

  const marcasChasis: MarcaCatalogo[] = [
    'Mercedes-Benz', 'Volvo', 'Hino', 'Scania', 'Volkswagen', 'Chevrolet', 'Isuzu',
  ].map((nombre, index) => ({ id: index + 1, nombre, estado: 'Activo' }))

  const marcasCarroceria: MarcaCatalogo[] = [
    'Marcopolo', 'Busscar', 'King Long', 'Yutong', 'Higer', 'Ayats', 'Imce',
  ].map((nombre, index) => ({ id: index + 1, nombre, estado: 'Activo' }))

  const tiposAsiento: TipoAsientoOperativo[] = [
    {
      id: 1,
      nombre: 'Normal',
      colorHex: '#3498db',
      recargoPorcentaje: 0,
      descripcion: 'Asiento estándar. Tarifa base de la frecuencia.',
      bloqueado: true,
      estado: true,
    },
    {
      id: 2,
      nombre: 'VIP',
      colorHex: '#e74c3c',
      recargoPorcentaje: 30,
      descripcion: 'Mayor reclinación y espacio. Recargo del 30 %.',
      bloqueado: false,
      estado: true,
    },
    {
      id: 3,
      nombre: 'Ejecutivo',
      colorHex: '#f39c12',
      recargoPorcentaje: 15,
      descripcion: 'Servicio semi-cama con recargo del 15 %.',
      bloqueado: false,
      estado: true,
    },
    {
      id: 4,
      nombre: 'Estudiantil',
      colorHex: '#10b981',
      recargoPorcentaje: 10,
      descripcion: 'Tarifa preferencial para estudiantes.',
      bloqueado: false,
      estado: true,
    },
  ]

  const plantillas: PlantillaAsiento[] = [
    ...crearPlantillasBase(),
    {
      id: 1,
      cooperativaId: 1,
      nombre: 'Bus 50 asientos · 1 piso',
      filas: 13,
      columnas: 4,
      pisos: 1,
      celdas: generarCeldasBase(13, 4, 1),
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      cooperativaId: 1,
      nombre: 'Bus 60 asientos · 2 pisos',
      filas: 9,
      columnas: 4,
      pisos: 2,
      celdas: generarCeldasBase(9, 4, 2),
      createdAt: new Date().toISOString(),
    },
  ]

  const buses: BusOperativo[] = [
    { id: 1, cooperativaId: 1, grupoId: 1, numero: '101', placa: 'PBA-1010', totalAsientos: 50, marcaChasis: 'Mercedes-Benz', marcaCarroceria: 'Marcopolo', anio: 2022, propietario: '', plantillaId: 1, fotoUrl: '', estructura: 'UnPiso', estado: 'Activo' },
    { id: 2, cooperativaId: 1, grupoId: 1, numero: '102', placa: 'PBA-1020', totalAsientos: 50, marcaChasis: 'Volvo', marcaCarroceria: 'Busscar', anio: 2021, propietario: '', plantillaId: 1, fotoUrl: '', estructura: 'UnPiso', estado: 'Activo' },
    { id: 3, cooperativaId: 1, grupoId: 1, numero: '103', placa: 'PBA-1030', totalAsientos: 60, marcaChasis: 'Hino', marcaCarroceria: 'King Long', anio: 2023, propietario: '', plantillaId: 2, fotoUrl: '', estructura: 'DosPisos', estado: 'Activo' },
    { id: 4, cooperativaId: 1, grupoId: 1, numero: '104', placa: 'PBA-1040', totalAsientos: 60, marcaChasis: 'Scania', marcaCarroceria: 'Yutong', anio: 2023, propietario: '', plantillaId: 2, fotoUrl: '', estructura: 'DosPisos', estado: 'Activo' },
    { id: 5, cooperativaId: 1, grupoId: 1, numero: '105', placa: 'PBA-1050', totalAsientos: 50, marcaChasis: 'Volkswagen', marcaCarroceria: 'Marcopolo', anio: 2020, propietario: '', plantillaId: 1, fotoUrl: '', estructura: 'UnPiso', estado: 'Activo' },
    { id: 6, cooperativaId: 1, grupoId: 1, numero: '106', placa: 'PBA-1060', totalAsientos: 50, marcaChasis: 'Chevrolet', marcaCarroceria: 'Higer', anio: 2019, propietario: '', plantillaId: 1, fotoUrl: '', estructura: 'UnPiso', estado: 'Activo' },
    { id: 7, cooperativaId: 1, grupoId: 1, numero: '107', placa: 'PBA-1070', totalAsientos: 60, marcaChasis: 'Isuzu', marcaCarroceria: 'Ayats', anio: 2022, propietario: '', plantillaId: 2, fotoUrl: '', estructura: 'DosPisos', estado: 'Activo' },
    { id: 8, cooperativaId: 1, grupoId: 1, numero: '108', placa: 'PBA-1080', totalAsientos: 50, marcaChasis: 'Mercedes-Benz', marcaCarroceria: 'Imce', anio: 2021, propietario: '', plantillaId: 1, fotoUrl: '', estructura: 'UnPiso', estado: 'Activo' },
    { id: 9, cooperativaId: 1, grupoId: 2, numero: '201', placa: 'PBB-2010', totalAsientos: 40, marcaChasis: 'Volvo', marcaCarroceria: 'Marcopolo', anio: 2023, propietario: '', plantillaId: 1, fotoUrl: '', estructura: 'UnPiso', estado: 'Activo' },
    { id: 10, cooperativaId: 1, grupoId: 2, numero: '202', placa: 'PBB-2020', totalAsientos: 40, marcaChasis: 'Scania', marcaCarroceria: 'Busscar', anio: 2022, propietario: '', plantillaId: 1, fotoUrl: '', estructura: 'UnPiso', estado: 'Activo' },
  ]

  const todosLosDias = [...DIAS_OPERACION]
  const frecuencias: FrecuenciaOperativa[] = [
    { id: 1, cooperativaId: 1, grupoId: 1, provinciaOrigen: 'Pichincha', cantonOrigen: 'Quito', provinciaDestino: 'Guayas', cantonDestino: 'Guayaquil', horaSalida: '06:00', diasOperacion: todosLosDias, esDirecto: true, paradas: [], resolucionAnt: 'ANT-2024-001', tarifaBase: 12.5, activa: true, createdAt: new Date().toISOString() },
    { id: 2, cooperativaId: 1, grupoId: 1, provinciaOrigen: 'Pichincha', cantonOrigen: 'Quito', provinciaDestino: 'Azuay', cantonDestino: 'Cuenca', horaSalida: '08:30', diasOperacion: todosLosDias, esDirecto: false, paradas: ['Latacunga', 'Riobamba'], resolucionAnt: 'ANT-2024-002', tarifaBase: 10, activa: true, createdAt: new Date().toISOString() },
    { id: 3, cooperativaId: 1, grupoId: 1, provinciaOrigen: 'Guayas', cantonOrigen: 'Guayaquil', provinciaDestino: 'Manabí', cantonDestino: 'Manta', horaSalida: '10:00', diasOperacion: todosLosDias, esDirecto: true, paradas: [], resolucionAnt: 'ANT-2024-003', tarifaBase: 9.5, activa: true, createdAt: new Date().toISOString() },
    { id: 4, cooperativaId: 1, grupoId: 1, provinciaOrigen: 'Azuay', cantonOrigen: 'Cuenca', provinciaDestino: 'Pichincha', cantonDestino: 'Quito', horaSalida: '13:30', diasOperacion: todosLosDias, esDirecto: false, paradas: ['Alausí', 'Ambato'], resolucionAnt: 'ANT-2024-004', tarifaBase: 11, activa: true, createdAt: new Date().toISOString() },
    { id: 5, cooperativaId: 1, grupoId: 1, provinciaOrigen: 'Manabí', cantonOrigen: 'Manta', provinciaDestino: 'Pichincha', cantonDestino: 'Quito', horaSalida: '16:00', diasOperacion: todosLosDias, esDirecto: true, paradas: [], resolucionAnt: 'ANT-2024-005', tarifaBase: 14, activa: true, createdAt: new Date().toISOString() },
    { id: 6, cooperativaId: 1, grupoId: 1, provinciaOrigen: 'Pichincha', cantonOrigen: 'Quito', provinciaDestino: 'Tungurahua', cantonDestino: 'Ambato', horaSalida: '18:30', diasOperacion: todosLosDias, esDirecto: true, paradas: [], resolucionAnt: 'ANT-2024-006', tarifaBase: 5.5, activa: true, createdAt: new Date().toISOString() },
    { id: 7, cooperativaId: 1, grupoId: 2, provinciaOrigen: 'Pichincha', cantonOrigen: 'Quito', provinciaDestino: 'Guayas', cantonDestino: 'Guayaquil', horaSalida: '07:15', diasOperacion: ['Lunes', 'Miercoles', 'Viernes'], esDirecto: true, paradas: [], resolucionAnt: 'ANT-2024-007', tarifaBase: 18, activa: true, createdAt: new Date().toISOString() },
    { id: 8, cooperativaId: 1, grupoId: 2, provinciaOrigen: 'Guayas', cantonOrigen: 'Guayaquil', provinciaDestino: 'Azuay', cantonDestino: 'Cuenca', horaSalida: '15:45', diasOperacion: ['Martes', 'Jueves', 'Sabado'], esDirecto: false, paradas: ['Machala'], resolucionAnt: 'ANT-2024-008', tarifaBase: 16, activa: true, createdAt: new Date().toISOString() },
  ]

  const usuarios: UsuarioOperativo[] = [
    {
      id: 'super-admin',
      cooperativaId: 0,
      nombres: 'Super',
      apellidos: 'Administrador',
      cedula: '1710034065',
      email: 'admin@transporte.ec',
      rol: 'admin',
      activo: true,
    },
    {
      id: 'cooperativa-admin',
      cooperativaId: 1,
      nombres: 'Carmen',
      apellidos: 'Cooperativa Demo',
      cedula: '1712345750',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: 'admin',
      activo: true,
    },
  ]

  const clientes: ClienteDemo[] = [
    { cedula: '1710034065', nombres: 'Super', apellidos: 'Administrador', email: 'admin@transporte.ec', telefono: '0990000001' },
    { cedula: '0102030405', nombres: 'María Fernanda', apellidos: 'Gómez Silva', email: 'maria.gomez@correo.ec', telefono: '0990000002' },
    { cedula: '0923456789', nombres: 'Carlos Andrés', apellidos: 'Pérez Ruiz', email: 'carlos.perez@correo.ec', telefono: '0990000003' },
    { cedula: '1102345678', nombres: 'Ana Lucía', apellidos: 'Torres Vega', email: 'ana.torres@correo.ec', telefono: '0990000004' },
    { cedula: '1803456789', nombres: 'Jorge Luis', apellidos: 'Mera Cedeño', email: 'jorge.mera@correo.ec', telefono: '0990000005' },
  ]

  return {
    cooperativas,
    grupos,
    marcasChasis,
    marcasCarroceria,
    provincias,
    cantones,
    tiposAsiento,
    plantillas,
    buses,
    frecuencias,
    hojas: [],
    usuarios,
    clientes,
  }
}

function nombreNormalizado(nombre: string): string {
  return nombre.trim().toLocaleLowerCase('es')
}

function rucNormalizado(ruc: string): string {
  return ruc.replace(/\D/g, '')
}

function esCooperativaLegacy(cooperativa: CooperativaOperativa): boolean {
  const nombre = nombreNormalizado(cooperativa.nombre ?? '')
  return COOPERATIVAS_LEGACY.some((legacy) => nombreNormalizado(legacy) === nombre)
}

function esCooperativaDemo(cooperativa: CooperativaOperativa): boolean {
  return (
    nombreNormalizado(cooperativa.nombre ?? '') === nombreNormalizado(COOPERATIVA_DEMO.nombre) ||
    rucNormalizado(cooperativa.ruc ?? '') === COOPERATIVA_DEMO.ruc
  )
}

/**
 * Los navegadores que ya usaron la demo guardaron cooperativas de relleno.
 * Las reemplazamos por la única cooperativa real y eliminamos duplicados por
 * RUC (por ejemplo, el espejo con otro Id que crea la sincronización remota).
 */
function migrarCooperativas(
  guardadas: CooperativaOperativa[] | undefined,
  base: CooperativaOperativa[],
): CooperativaOperativa[] {
  const lista = Array.isArray(guardadas) ? guardadas : base
  const resultado: CooperativaOperativa[] = []
  let demoAgregada = false

  for (const cooperativa of lista) {
    if (esCooperativaLegacy(cooperativa) || esCooperativaDemo(cooperativa)) {
      if (!demoAgregada) {
        const demoBase = base.find((item) => item.id === 1) ?? base[0]
        resultado.push({
          ...(esCooperativaLegacy(cooperativa) ? demoBase : cooperativa),
          ...COOPERATIVA_DEMO,
          logoUrl: cooperativa.logoUrl || COOPERATIVA_DEMO.logoUrl,
          createdAt: cooperativa.createdAt || demoBase.createdAt,
        })
        demoAgregada = true
      }
      continue
    }
    resultado.push(cooperativa)
  }

  if (!demoAgregada) {
    resultado.unshift({ ...base[0], createdAt: new Date().toISOString() })
  }
  return resultado
}

function cargarEstado(): EstadoPersistido {
  if (typeof window === 'undefined' || !window.localStorage) return crearSemilla()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return crearSemilla()
    const guardado = JSON.parse(raw) as Partial<EstadoPersistido>
    const base = crearSemilla()
    return {
      cooperativas: migrarCooperativas(guardado.cooperativas, base.cooperativas),
      grupos: guardado.grupos ?? base.grupos,
      marcasChasis: guardado.marcasChasis ?? base.marcasChasis,
      marcasCarroceria: guardado.marcasCarroceria ?? base.marcasCarroceria,
      provincias: guardado.provincias ?? base.provincias,
      cantones: guardado.cantones ?? base.cantones,
      tiposAsiento: guardado.tiposAsiento ?? base.tiposAsiento,
      plantillas: combinarPlantillasBase(guardado.plantillas, base.plantillas),
      buses: guardado.buses ?? base.buses,
      frecuencias: guardado.frecuencias ?? base.frecuencias,
      hojas: guardado.hojas ?? base.hojas,
      usuarios: guardado.usuarios ?? base.usuarios,
      clientes: guardado.clientes ?? base.clientes,
    }
  } catch {
    return crearSemilla()
  }
}

function siguienteId(items: { id: number }[]): number {
  return items.reduce((maximo, item) => Math.max(maximo, item.id), 0) + 1
}

/** Id estable y legible para provincias nuevas (`Los Ríos` → `los-rios`). */
function slugIdProvincia(nombre: string, provincias: ProvinciaOperativa[]): string {
  const base =
    nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'provincia'
  if (!provincias.some((provincia) => provincia.id === base)) return base
  let sufijo = 2
  while (provincias.some((provincia) => provincia.id === `${base}-${sufijo}`)) sufijo += 1
  return `${base}-${sufijo}`
}

export const useOperacionStore = defineStore('operacion', () => {
  const semilla = cargarEstado()

  const cooperativas = ref<CooperativaOperativa[]>(semilla.cooperativas)
  const grupos = ref<GrupoBus[]>(semilla.grupos)
  const marcasChasis = ref<MarcaCatalogo[]>(semilla.marcasChasis)
  const marcasCarroceria = ref<MarcaCatalogo[]>(semilla.marcasCarroceria)
  const provincias = ref<ProvinciaOperativa[]>(semilla.provincias)
  const cantones = ref<CantonOperativo[]>(semilla.cantones)
  const tiposAsiento = ref<TipoAsientoOperativo[]>(semilla.tiposAsiento)
  const plantillas = ref<PlantillaAsiento[]>(semilla.plantillas)
  const buses = ref<BusOperativo[]>(semilla.buses)
  const frecuencias = ref<FrecuenciaOperativa[]>(semilla.frecuencias)
  const hojas = ref<HojaRutaAutomatizada[]>(semilla.hojas)
  const usuarios = ref<UsuarioOperativo[]>(semilla.usuarios)
  const clientes = ref<ClienteDemo[]>(semilla.clientes)

  function persistir(): void {
    if (typeof window === 'undefined' || !window.localStorage) return
    try {
      const estado: EstadoPersistido = {
        cooperativas: cooperativas.value,
        grupos: grupos.value,
        marcasChasis: marcasChasis.value,
        marcasCarroceria: marcasCarroceria.value,
        provincias: provincias.value,
        cantones: cantones.value,
        tiposAsiento: tiposAsiento.value,
        plantillas: plantillas.value,
        buses: buses.value,
        frecuencias: frecuencias.value,
        hojas: hojas.value,
        usuarios: usuarios.value,
        clientes: clientes.value,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(estado))
    } catch {
      /* almacenamiento no disponible */
    }
  }

  watch(
    [cooperativas, grupos, marcasChasis, marcasCarroceria, provincias, cantones, tiposAsiento, plantillas, buses, frecuencias, hojas, usuarios, clientes],
    persistir,
    { deep: true },
  )

  // ---------------------------------------------------------------------------
  // Cooperativas (Superadmin / white-label)
  // ---------------------------------------------------------------------------
  function obtenerCooperativa(id: number): CooperativaOperativa | undefined {
    return cooperativas.value.find((c) => c.id === id)
  }

  function crearCooperativa(
    datos: Omit<CooperativaOperativa, 'id' | 'createdAt' | 'estado'> & {
      id?: number
      estado?: CooperativaOperativa['estado']
    },
  ): CooperativaOperativa {
    const { id, ...resto } = datos
    const nueva: CooperativaOperativa = {
      ...resto,
      id: id ?? siguienteId(cooperativas.value),
      estado: datos.estado ?? 'Activa',
      createdAt: new Date().toISOString(),
    }
    cooperativas.value = [...cooperativas.value, nueva]
    return nueva
  }

  function actualizarCooperativa(id: number, cambios: Partial<CooperativaOperativa>): CooperativaOperativa | null {
    let actualizada: CooperativaOperativa | null = null
    cooperativas.value = cooperativas.value.map((c) => {
      if (c.id !== id) return c
      actualizada = { ...c, ...cambios, id: c.id }
      return actualizada
    })
    return actualizada
  }

  function eliminarCooperativa(id: number): void {
    cooperativas.value = cooperativas.value.filter((c) => c.id !== id)
    grupos.value = grupos.value.filter((g) => g.cooperativaId !== id)
    buses.value = buses.value.filter((b) => b.cooperativaId !== id)
    frecuencias.value = frecuencias.value.filter((f) => f.cooperativaId !== id)
    hojas.value = hojas.value.filter((h) => h.cooperativaId !== id)
  }

  // ---------------------------------------------------------------------------
  // Grupos de buses
  // ---------------------------------------------------------------------------
  function gruposDe(cooperativaId: number): GrupoBus[] {
    return grupos.value.filter((g) => g.cooperativaId === cooperativaId)
  }

  function crearGrupo(datos: Omit<GrupoBus, 'id' | 'createdAt' | 'estado'> & { estado?: GrupoBus['estado'] }): GrupoBus {
    const nuevo: GrupoBus = {
      ...datos,
      id: siguienteId(grupos.value),
      estado: datos.estado ?? 'Activo',
      createdAt: new Date().toISOString(),
    }
    grupos.value = [...grupos.value, nuevo]
    return nuevo
  }

  function actualizarGrupo(id: number, cambios: Partial<GrupoBus>): void {
    grupos.value = grupos.value.map((g) => (g.id === id ? { ...g, ...cambios, id } : g))
  }

  function eliminarGrupo(id: number): void {
    const tieneBuses = buses.value.some((b) => b.grupoId === id)
    const tieneFrecuencias = frecuencias.value.some((f) => f.grupoId === id)
    if (tieneBuses || tieneFrecuencias) {
      throw new Error('No se puede eliminar un grupo con buses o frecuencias asignadas.')
    }
    grupos.value = grupos.value.filter((g) => g.id !== id)
  }

  function asignarBusAGrupo(busId: number, grupoId: number | null): void {
    buses.value = buses.value.map((b) => (b.id === busId ? { ...b, grupoId } : b))
  }

  function asignarFrecuenciaAGrupo(frecuenciaId: number, grupoId: number | null): void {
    frecuencias.value = frecuencias.value.map((f) =>
      f.id === frecuenciaId ? { ...f, grupoId } : f,
    )
  }

  // ---------------------------------------------------------------------------
  // Catálogos globales
  // ---------------------------------------------------------------------------
  function crearMarca(tipo: 'chasis' | 'carroceria', nombre: string): MarcaCatalogo {
    const lista = tipo === 'chasis' ? marcasChasis : marcasCarroceria
    const nueva: MarcaCatalogo = { id: siguienteId(lista.value), nombre: nombre.trim(), estado: 'Activo' }
    lista.value = [...lista.value, nueva]
    return nueva
  }

  function actualizarMarca(tipo: 'chasis' | 'carroceria', id: number, cambios: Partial<MarcaCatalogo>): void {
    const lista = tipo === 'chasis' ? marcasChasis : marcasCarroceria
    lista.value = lista.value.map((m) => (m.id === id ? { ...m, ...cambios, id } : m))
  }

  function eliminarMarca(tipo: 'chasis' | 'carroceria', id: number): void {
    const lista = tipo === 'chasis' ? marcasChasis : marcasCarroceria
    lista.value = lista.value.filter((m) => m.id !== id)
  }

  function crearProvincia(
    nombre: string,
    estado: ProvinciaOperativa['estado'] = 'Activo',
  ): ProvinciaOperativa {
    const nombreLimpio = nombre.trim()
    if (!nombreLimpio) throw new Error('El nombre de la provincia es obligatorio.')
    const nueva: ProvinciaOperativa = {
      id: slugIdProvincia(nombreLimpio, provincias.value),
      nombre: nombreLimpio,
      estado,
    }
    provincias.value = [...provincias.value, nueva]
    return nueva
  }

  function actualizarProvincia(
    id: string,
    cambios: Partial<Omit<ProvinciaOperativa, 'id'>>,
  ): ProvinciaOperativa | null {
    let actualizada: ProvinciaOperativa | null = null
    provincias.value = provincias.value.map((provincia) => {
      if (provincia.id !== id) return provincia
      actualizada = {
        ...provincia,
        ...cambios,
        id: provincia.id,
        nombre: cambios.nombre?.trim() || provincia.nombre,
      }
      return actualizada
    })
    return actualizada
  }

  function eliminarProvincia(id: string): number {
    const cantidad = cantones.value.filter((canton) => canton.provinciaId === id).length
    provincias.value = provincias.value.filter((provincia) => provincia.id !== id)
    cantones.value = cantones.value.filter((canton) => canton.provinciaId !== id)
    return cantidad
  }

  function crearCanton(provinciaId: string, nombre: string): CantonOperativo {
    const nuevo: CantonOperativo = {
      id: siguienteId(cantones.value),
      provinciaId,
      nombre: nombre.trim(),
      estado: 'Activo',
    }
    cantones.value = [...cantones.value, nuevo]
    return nuevo
  }

  function actualizarCanton(
    id: number,
    cambios: Partial<Omit<CantonOperativo, 'id'>>,
  ): CantonOperativo | null {
    let actualizado: CantonOperativo | null = null
    cantones.value = cantones.value.map((canton) => {
      if (canton.id !== id) return canton
      actualizado = {
        ...canton,
        ...cambios,
        id: canton.id,
        nombre: cambios.nombre?.trim() || canton.nombre,
      }
      return actualizado
    })
    return actualizado
  }

  function eliminarCanton(id: number): void {
    cantones.value = cantones.value.filter((c) => c.id !== id)
  }

  function cantonesDe(provinciaId: string): CantonOperativo[] {
    return cantones.value.filter((c) => c.provinciaId === provinciaId)
  }

  function nombreProvincia(provinciaId: string): string {
    return provincias.value.find((p) => p.id === provinciaId)?.nombre ?? provinciaId
  }

  // ---------------------------------------------------------------------------
  // Tipos de asiento
  // ---------------------------------------------------------------------------
  function crearTipoAsiento(datos: Omit<TipoAsientoOperativo, 'id' | 'bloqueado' | 'estado'>): TipoAsientoOperativo {
    const nuevo: TipoAsientoOperativo = {
      ...datos,
      id: siguienteId(tiposAsiento.value),
      bloqueado: false,
      estado: true,
    }
    tiposAsiento.value = [...tiposAsiento.value, nuevo]
    return nuevo
  }

  function actualizarTipoAsiento(id: number, cambios: Partial<TipoAsientoOperativo>): void {
    tiposAsiento.value = tiposAsiento.value.map((t) => {
      if (t.id !== id) return t
      if (t.bloqueado) {
        // El tipo Normal es la referencia tarifaria: nombre y recargo no cambian.
        return { ...t, colorHex: cambios.colorHex ?? t.colorHex, descripcion: cambios.descripcion ?? t.descripcion }
      }
      return { ...t, ...cambios, id, bloqueado: t.bloqueado }
    })
  }

  function eliminarTipoAsiento(id: number): void {
    const tipo = tiposAsiento.value.find((t) => t.id === id)
    if (tipo?.bloqueado) throw new Error('El tipo Normal es obligatorio y no puede eliminarse.')
    tiposAsiento.value = tiposAsiento.value.filter((t) => t.id !== id)
  }

  function precioConRecargo(tarifaBase: number, nombreTipo: string): number {
    const tipo = tiposAsiento.value.find(
      (t) => t.nombre.toLowerCase() === nombreTipo.toLowerCase(),
    )
    const recargo = tipo?.recargoPorcentaje ?? 0
    return Number((tarifaBase * (1 + recargo / 100)).toFixed(2))
  }

  // ---------------------------------------------------------------------------
  // Plantillas de asientos
  // ---------------------------------------------------------------------------
  function crearPlantilla(datos: Omit<PlantillaAsiento, 'id' | 'createdAt' | 'celdas'> & { celdas?: CeldaPlantilla[] }): PlantillaAsiento {
    const nueva: PlantillaAsiento = {
      ...datos,
      celdas: datos.celdas ?? generarCeldasBase(datos.filas, datos.columnas, datos.pisos),
      id: siguienteId(plantillas.value),
      createdAt: new Date().toISOString(),
    }
    plantillas.value = [...plantillas.value, nueva]
    return nueva
  }

  function actualizarPlantilla(id: number, cambios: Partial<PlantillaAsiento>): void {
    plantillas.value = plantillas.value.map((p) => (p.id === id ? { ...p, ...cambios, id } : p))
  }

  function eliminarPlantilla(id: number): void {
    if (buses.value.some((b) => b.plantillaId === id)) {
      throw new Error('La plantilla está asignada a un bus y no puede eliminarse.')
    }
    plantillas.value = plantillas.value.filter((p) => p.id !== id)
  }

  function totalAsientosPlantilla(plantilla: PlantillaAsiento): number {
    return contarAsientos(plantilla.celdas)
  }

  // ---------------------------------------------------------------------------
  // Buses y frecuencias operativas
  // ---------------------------------------------------------------------------
  function crearBus(datos: Omit<BusOperativo, 'id'>): BusOperativo {
    const nuevo: BusOperativo = { ...datos, id: siguienteId(buses.value) }
    buses.value = [...buses.value, nuevo]
    return nuevo
  }

  function actualizarBus(id: number, cambios: Partial<BusOperativo>): void {
    buses.value = buses.value.map((b) => (b.id === id ? { ...b, ...cambios, id } : b))
  }

  function eliminarBus(id: number): void {
    buses.value = buses.value.filter((b) => b.id !== id)
  }

  function busesDeGrupo(grupoId: number, cooperativaId?: number): BusOperativo[] {
    return buses.value.filter(
      (b) =>
        b.grupoId === grupoId &&
        b.estado === 'Activo' &&
        (cooperativaId === undefined || b.cooperativaId === cooperativaId),
    )
  }

  function crearFrecuencia(datos: Omit<FrecuenciaOperativa, 'id' | 'createdAt'>): FrecuenciaOperativa {
    const nueva: FrecuenciaOperativa = {
      ...datos,
      id: siguienteId(frecuencias.value),
      createdAt: new Date().toISOString(),
    }
    frecuencias.value = [...frecuencias.value, nueva]
    return nueva
  }

  function actualizarFrecuencia(id: number, cambios: Partial<FrecuenciaOperativa>): void {
    frecuencias.value = frecuencias.value.map((f) => (f.id === id ? { ...f, ...cambios, id } : f))
  }

  function eliminarFrecuencia(id: number): void {
    frecuencias.value = frecuencias.value.filter((f) => f.id !== id)
  }

  function frecuenciasDeGrupo(grupoId: number, cooperativaId?: number): FrecuenciaOperativa[] {
    return frecuencias.value.filter(
      (f) => f.grupoId === grupoId && (cooperativaId === undefined || f.cooperativaId === cooperativaId),
    )
  }

  function etiquetaFrecuencia(frecuencia: FrecuenciaOperativa): string {
    return `${frecuencia.cantonOrigen} - ${frecuencia.cantonDestino} - ${frecuencia.horaSalida}`
  }

  function nombreBus(id: number | null): string {
    if (!id) return '—'
    const bus = buses.value.find((b) => b.id === id)
    return bus ? `Bus ${bus.numero}` : `Bus #${id}`
  }

  // ---------------------------------------------------------------------------
  // Hojas de ruta automatizadas
  // ---------------------------------------------------------------------------
  function descansosDeHoja(hoja: HojaRutaAutomatizada): DescansoHojaRuta[] {
    return hoja.descansos ?? []
  }

  function incidentesDeHoja(hojaId?: number): IncidenteHojaRuta[] {
    if (!hojaId) return []
    const hoja = hojas.value.find((h) => h.id === hojaId)
    return [...(hoja?.incidentes ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  function registrarIncidente(datos: DatosIncidenteHoja): IncidenteHojaRuta {
    const incidente: IncidenteHojaRuta = {
      id: idIncidente(),
      hojaId: datos.hojaId,
      fecha: datos.fecha,
      frecuenciaId: datos.frecuenciaId ?? null,
      busAfectadoId: datos.busAfectadoId ?? null,
      busReemplazoId: datos.busReemplazoId ?? null,
      tipo: datos.tipo ?? 'Reemplazo',
      motivo: datos.motivo?.trim() || 'Cambio registrado desde la matriz.',
      registradoPor: datos.registradoPor?.trim() || 'Operador',
      createdAt: new Date().toISOString(),
    }

    hojas.value = hojas.value.map((hoja) =>
      hoja.id === datos.hojaId
        ? { ...hoja, incidentes: [incidente, ...incidentesDeHoja(hoja.id)] }
        : hoja,
    )
    return incidente
  }

  function busesEnDescanso(hojaId: number, fecha: string): number[] {
    const hoja = hojas.value.find((h) => h.id === hojaId)
    return (hoja?.descansos ?? [])
      .filter((descanso) => descanso.fecha === fecha)
      .map((descanso) => descanso.busId)
  }

  function todosBusesDeGrupo(grupoId: number, cooperativaId?: number): BusOperativo[] {
    return buses.value
      .filter(
        (bus) =>
          bus.grupoId === grupoId &&
          (cooperativaId === undefined || bus.cooperativaId === cooperativaId),
      )
      .sort((a, b) => {
        const numeroA = Number(a.numero) || Number.MAX_SAFE_INTEGER
        const numeroB = Number(b.numero) || Number.MAX_SAFE_INTEGER
        return numeroA - numeroB || a.id - b.id
      })
  }

  function hojasDeGrupo(grupoId: number): HojaRutaAutomatizada[] {
    return hojas.value.filter((h) => h.grupoId === grupoId)
  }

  function hojaDeFecha(grupoId: number, fecha: string): HojaRutaAutomatizada | undefined {
    return hojas.value.find((h) => h.grupoId === grupoId && h.fechaInicio === fecha)
  }

  function crearHojaAutomatizada(
    grupoId: number,
    fechaInicio: string,
    dias: number,
    creadaPor: string,
  ): HojaRutaAutomatizada {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaInicio)) {
      throw new Error('Selecciona una fecha de inicio válida en el calendario.')
    }
    if (!Number.isInteger(dias) || dias < 1 || dias > 31) {
      throw new Error('La vigencia debe estar entre 1 y 31 días.')
    }
    if (hojaDeFecha(grupoId, fechaInicio)) {
      throw new Error('Ya existe una hoja para ese grupo y fecha. Elimínela antes de generar otra.')
    }

    // El grupo pertenece a una cooperativa: nunca se mezclan buses ni rutas
    // de otra cooperativa aunque los IDs coincidan con los de la demo local.
    const cooperativaDelGrupo = grupos.value.find((grupo) => grupo.id === grupoId)?.cooperativaId
    const activas = frecuenciasDeGrupo(grupoId, cooperativaDelGrupo)
      .filter((f) => f.activa)
      .sort((a, b) => a.horaSalida.localeCompare(b.horaSalida))
    if (!activas.length) {
      throw new Error('El grupo no tiene frecuencias activas para programar.')
    }

    const requeridos = activas.length + 2
    const activos = todosBusesDeGrupo(grupoId, cooperativaDelGrupo).filter(
      (bus) => bus.estado === 'Activo',
    )
    if (activos.length < requeridos) {
      throw new Error(
        `Se requieren al menos ${requeridos} buses activos en el grupo (${activas.length} frecuencias + 2 de descanso). Actualmente hay ${activos.length}.`,
      )
    }

    // Ciclo exacto N+2: cada bus cubre una frecuencia distinta por día y
    // descansa 2 días. Si hay buses adicionales, quedan "en parada" y no se
    // incluyen en la rotación automática.
    const rotacion = activos.slice(0, requeridos)
    const celdas: CeldaHojaRuta[] = []
    const descansos: DescansoHojaRuta[] = []

    for (let dia = 0; dia < dias; dia += 1) {
      const fecha = sumarDias(fechaInicio, dia)
      const ocupados = new Set<number>()
      activas.forEach((frecuencia, indice) => {
        const bus = rotacion[(indice + dia) % rotacion.length]
        ocupados.add(bus.id)
        celdas.push({
          frecuenciaId: frecuencia.id,
          fecha,
          busId: bus.id,
          manual: false,
          descanso: false,
          iniciada: false,
        })
      })
      rotacion
        .filter((bus) => !ocupados.has(bus.id))
        .forEach((bus) => descansos.push({ busId: bus.id, fecha, motivo: 'Rotación' }))
    }

    const nueva: HojaRutaAutomatizada = {
      id: siguienteId(hojas.value),
      cooperativaId: activas[0].cooperativaId,
      grupoId,
      fechaInicio,
      dias,
      estado: 'Borrador',
      celdas,
      descansos,
      incidentes: [],
      creadaPor,
      createdAt: new Date().toISOString(),
    }
    hojas.value = [...hojas.value, nueva]
    return nueva
  }

  function reemplazarBusEnCelda(
    hojaId: number,
    frecuenciaId: number,
    fecha: string,
    busId: number | null,
    datosIncidente?: Omit<DatosIncidenteHoja, 'hojaId' | 'fecha' | 'frecuenciaId' | 'busAfectadoId' | 'busReemplazoId'>,
  ): void {
    const hoja = hojas.value.find((h) => h.id === hojaId)
    if (!hoja) throw new Error('Hoja de ruta no encontrada.')
    if (hoja.estado === 'Publicada') {
      throw new Error('Una hoja publicada no admite cambios de buses.')
    }
    const celda = hoja.celdas.find((c) => c.frecuenciaId === frecuenciaId && c.fecha === fecha)
    if (!celda) throw new Error('La celda seleccionada no pertenece a la hoja.')

    if (busId) {
      const bus = buses.value.find((b) => b.id === busId)
      if (!bus || bus.grupoId !== hoja.grupoId) {
        throw new Error('El bus seleccionado no pertenece al grupo operativo.')
      }
      const ocupado = hoja.celdas.some(
        (c) => c.fecha === fecha && c.busId === busId && c.frecuenciaId !== frecuenciaId,
      )
      if (ocupado) {
        throw new Error(`El ${nombreBus(busId)} ya tiene una frecuencia asignada en esa fecha.`)
      }
    }

    const busAnterior = celda.busId
    const descansos = descansosDeHoja(hoja).filter(
      (descanso) => !(descanso.fecha === fecha && descanso.busId === busId),
    )
    if (busId && busAnterior && busAnterior !== busId) {
      descansos.push({ busId: busAnterior, fecha, motivo: 'Manual' })
    }

    hojas.value = hojas.value.map((h) => {
      if (h.id !== hojaId) return h
      return {
        ...h,
        descansos,
        celdas: h.celdas.map((c) =>
          c.frecuenciaId === frecuenciaId && c.fecha === fecha
            ? { ...c, busId, manual: true }
            : c,
        ),
      }
    })

    if (datosIncidente && busAnterior !== busId) {
      registrarIncidente({
        ...datosIncidente,
        hojaId,
        fecha,
        frecuenciaId,
        busAfectadoId: busAnterior,
        busReemplazoId: busId,
        tipo: datosIncidente.tipo ?? 'Reemplazo',
        motivo: datosIncidente.motivo || 'Reemplazo manual en la matriz.',
      })
    }
  }

  function cambiarEstadoHoja(hojaId: number, estado: EstadoHojaAutomatizada): void {
    const hoja = hojas.value.find((h) => h.id === hojaId)
    if (!hoja) throw new Error('Hoja de ruta no encontrada.')
    if (hoja.estado === estado) return

    const permitidos: Record<EstadoHojaAutomatizada, EstadoHojaAutomatizada[]> = {
      Borrador: ['Guardada'],
      Guardada: ['Borrador', 'Publicada'],
      Publicada: [],
    }
    if (!permitidos[hoja.estado].includes(estado)) {
      throw new Error(
        hoja.estado === 'Publicada'
          ? 'La hoja ya fue publicada y no puede modificarse.'
          : 'La hoja debe guardarse como final antes de publicarse.',
      )
    }
    hojas.value = hojas.value.map((h) => (h.id === hojaId ? { ...h, estado } : h))
  }

  function eliminarHoja(hojaId: number): void {
    hojas.value = hojas.value.filter((h) => h.id !== hojaId)
  }

  /**
   * Una frecuencia/fecha habilita venta solo cuando existe una hoja PUBLICADA
   * con bus asignado para esa fecha. Ni el borrador ni una hoja guardada sin
   * publicar habilitan compras: la programación publicada es la que manda.
   */
  function ventaHabilitada(
    grupoId: number | null,
    fecha: string,
    frecuenciaId?: number | null,
  ): boolean {
    const hojasFecha = hojas.value.filter(
      (h) =>
        (!grupoId || h.grupoId === grupoId) &&
        fecha >= h.fechaInicio &&
        fecha <= sumarDias(h.fechaInicio, h.dias - 1),
    )
    if (!hojasFecha.length) return false
    return hojasFecha.some((hoja) => {
      if (hoja.estado !== 'Publicada' && hoja.estado !== 'Guardada') return false
      return hoja.celdas.some(
        (celda) =>
          celda.fecha === fecha &&
          celda.busId !== null &&
          (!frecuenciaId || celda.frecuenciaId === frecuenciaId),
      )
    })
  }

  /** Registra una parada informativa; no altera celdas ni la rotación de la hoja. */
  function ponerBusEnParada(busId: number, datos: DatosIncidenteHoja): void {
    const bus = buses.value.find((b) => b.id === busId)
    if (!bus) throw new Error('Bus no encontrado.')
    actualizarBus(busId, { estado: 'Mantenimiento' })
    registrarIncidente({
      ...datos,
      busAfectadoId: busId,
      busReemplazoId: null,
      tipo: datos.tipo ?? 'Mantenimiento',
      motivo: datos.motivo?.trim() || 'Bus puesto en parada por el operador.',
    })
  }

  function reactivarBus(busId: number): void {
    actualizarBus(busId, { estado: 'Activo' })
  }

  function celdasDeBus(busId: number, fecha: string): Array<{ hoja: HojaRutaAutomatizada; celda: CeldaHojaRuta; frecuencia: FrecuenciaOperativa }> {
    const resultado: Array<{ hoja: HojaRutaAutomatizada; celda: CeldaHojaRuta; frecuencia: FrecuenciaOperativa }> = []
    hojas.value
      .filter((h) => h.estado === 'Guardada' || h.estado === 'Publicada')
      .forEach((hoja) => {
        hoja.celdas
          .filter((c) => c.busId === busId && c.fecha === fecha)
          .forEach((celda) => {
            const frecuencia = frecuencias.value.find((f) => f.id === celda.frecuenciaId)
            if (frecuencia) resultado.push({ hoja, celda, frecuencia })
          })
      })
    return resultado.sort((a, b) => a.frecuencia.horaSalida.localeCompare(b.frecuencia.horaSalida))
  }

  function iniciarCelda(hojaId: number, frecuenciaId: number, fecha: string): void {
    hojas.value = hojas.value.map((h) => {
      if (h.id !== hojaId) return h
      return {
        ...h,
        celdas: h.celdas.map((c) =>
          c.frecuenciaId === frecuenciaId && c.fecha === fecha
            ? { ...c, iniciada: true }
            : c,
        ),
      }
    })
  }

  // ---------------------------------------------------------------------------
  // Clientes / autocompletado por cédula
  // ---------------------------------------------------------------------------
  function buscarClientePorCedula(cedula: string): ClienteDemo | undefined {
    const valor = cedula.replace(/\D/g, '')
    if (!valor) return undefined
    return clientes.value.find((c) => c.cedula === valor)
  }

  function registrarCliente(cliente: ClienteDemo): void {
    if (!buscarClientePorCedula(cliente.cedula)) {
      clientes.value = [...clientes.value, cliente]
    }
  }

  function reiniciarDemo(): void {
    const base = crearSemilla()
    cooperativas.value = base.cooperativas
    grupos.value = base.grupos
    marcasChasis.value = base.marcasChasis
    marcasCarroceria.value = base.marcasCarroceria
    provincias.value = base.provincias
    cantones.value = base.cantones
    tiposAsiento.value = base.tiposAsiento
    plantillas.value = base.plantillas
    buses.value = base.buses
    frecuencias.value = base.frecuencias
    hojas.value = base.hojas
    usuarios.value = base.usuarios
    clientes.value = base.clientes
  }

  const cooperativaPorDefecto = computed(() => cooperativas.value[0])

  return {
    // estado
    cooperativas,
    grupos,
    marcasChasis,
    marcasCarroceria,
    provincias,
    cantones,
    tiposAsiento,
    plantillas,
    buses,
    frecuencias,
    hojas,
    usuarios,
    clientes,
    cooperativaPorDefecto,
    // cooperativas
    obtenerCooperativa,
    crearCooperativa,
    actualizarCooperativa,
    eliminarCooperativa,
    // grupos
    gruposDe,
    crearGrupo,
    actualizarGrupo,
    eliminarGrupo,
    asignarBusAGrupo,
    asignarFrecuenciaAGrupo,
    // catálogos
    crearMarca,
    actualizarMarca,
    eliminarMarca,
    crearProvincia,
    actualizarProvincia,
    eliminarProvincia,
    crearCanton,
    actualizarCanton,
    eliminarCanton,
    cantonesDe,
    nombreProvincia,
    // tipos de asiento
    crearTipoAsiento,
    actualizarTipoAsiento,
    eliminarTipoAsiento,
    precioConRecargo,
    // plantillas
    crearPlantilla,
    actualizarPlantilla,
    eliminarPlantilla,
    totalAsientosPlantilla,
    // buses / frecuencias
    crearBus,
    actualizarBus,
    eliminarBus,
    busesDeGrupo,
    crearFrecuencia,
    actualizarFrecuencia,
    eliminarFrecuencia,
    frecuenciasDeGrupo,
    etiquetaFrecuencia,
    nombreBus,
    // hojas
    hojasDeGrupo,
    hojaDeFecha,
    crearHojaAutomatizada,
    reemplazarBusEnCelda,
    cambiarEstadoHoja,
    eliminarHoja,
    ventaHabilitada,
    celdasDeBus,
    iniciarCelda,
    descansosDeHoja,
    incidentesDeHoja,
    registrarIncidente,
    busesEnDescanso,
    todosBusesDeGrupo,
    ponerBusEnParada,
    reactivarBus,
    // clientes
    buscarClientePorCedula,
    registrarCliente,
    reiniciarDemo,
    // utilidades
    sumarDias,
    nombreDia,
    hoyISO,
  }
})
