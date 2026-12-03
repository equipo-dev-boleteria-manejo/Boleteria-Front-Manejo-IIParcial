import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { supabase } from '../../Infrastructure/Api/supabaseClient'
import { useOperacionStore } from '../Store/operacionStore'
import { useOperacionRemota } from './useOperacionRemota'
import type { HojaRutaAutomatizada } from '../../Domain/Entities/Operacion'

const estado = vi.hoisted(() => ({
  user: null as null | { email?: string; cooperativaId?: number | null },
  grupos: [] as any[],
  buses: [] as any[],
  cooperativas: [] as any[],
  frecuencias: [] as any[],
  hojasRuta: [] as any[],
  celdasHoja: [] as any[],
  usuariosRemotos: [] as any[],
  eqCalls: [] as Array<[string, unknown]>,
  inCalls: [] as Array<[string, unknown]>,
  updates: [] as Array<{ tabla: string; valores: Record<string, unknown> }>,
  inserciones: [] as Array<{ tabla: string; filas: any[] }>,
}))

vi.mock('../Store/authStore', () => ({
  useAuthStore: () => ({ user: estado.user }),
}))

vi.mock('../../Infrastructure/Api/supabaseClient', () => {
  type TablaMock =
    | 'GruposBuses'
    | 'Buses'
    | 'Cooperativas'
    | 'Frecuencias'
    | 'HojasRutaAutomatizadas'
    | 'CeldasHojaRuta'
    | 'Usuarios'

  function crearBuilder(tabla: TablaMock) {
    let modo: 'select' | 'insert' | 'update' | 'delete' = 'select'
    let filtros: Array<[string, unknown]> = []
    let valores: Record<string, unknown> = {}
    let filasInsertar: any[] = []

    const filtrar = (filas: any[]) =>
      filas.filter((fila) =>
        filtros.every(([columna, valor]) =>
          Array.isArray(valor) ? valor.includes(fila[columna]) : fila[columna] === valor,
        ),
      )

    async function ejecutar() {
      const colecciones: Record<TablaMock, any[]> = {
        GruposBuses: estado.grupos,
        Buses: estado.buses,
        Cooperativas: estado.cooperativas,
        Frecuencias: estado.frecuencias,
        HojasRutaAutomatizadas: estado.hojasRuta,
        CeldasHojaRuta: estado.celdasHoja,
        Usuarios: estado.usuariosRemotos,
      }
      const coleccion = colecciones[tabla]
      if (modo === 'select') {
        const filas = filtrar(coleccion)
        return { data: [...filas], count: filas.length, error: null }
      }
      if (modo === 'insert') {
        estado.inserciones.push({ tabla, filas: [...filasInsertar] })
        const base = tabla === 'Cooperativas' ? 500 : tabla === 'GruposBuses' ? 800 : 900
        const fila = { Id: base + coleccion.length, ...filasInsertar[0] }
        coleccion.push(fila)
        return { data: fila, error: null }
      }
      if (modo === 'update') {
        estado.updates.push({ tabla, valores })
        filtrar(coleccion).forEach((fila) => Object.assign(fila, valores))
        return { data: filtrar(coleccion), error: null }
      }
      const ids = new Set(filtrar(coleccion).map((fila) => fila.Id))
      const restantes = coleccion.filter((fila) => !ids.has(fila.Id))
      coleccion.splice(0, coleccion.length, ...restantes)
      return { data: [], error: null }
    }

    const builder: any = {
      select: vi.fn(() => builder),
      eq: vi.fn((columna: string, valor: unknown) => {
        filtros.push([columna, valor])
        estado.eqCalls.push([columna, valor])
        return builder
      }),
      in: vi.fn((columna: string, valores: unknown) => {
        filtros.push([columna, valores])
        estado.inCalls.push([columna, valores])
        return builder
      }),
      insert: vi.fn((filas: any) => {
        modo = 'insert'
        filasInsertar = Array.isArray(filas) ? filas : [filas]
        return builder
      }),
      update: vi.fn((vals: Record<string, unknown>) => {
        modo = 'update'
        valores = vals
        return builder
      }),
      delete: vi.fn(() => {
        modo = 'delete'
        return builder
      }),
      single: vi.fn(async () => {
        const resultado = await ejecutar()
        return {
          data: Array.isArray(resultado.data) ? (resultado.data[0] ?? null) : resultado.data,
          count: resultado.count,
          error: resultado.error,
        }
      }),
      then: (onFulfilled: any, onRejected: any) => ejecutar().then(onFulfilled, onRejected),
    }
    return builder
  }

  return { supabase: { from: vi.fn((tabla: string) => crearBuilder(tabla as any)) } }
})

function grupoRemoto(id: number, cooperativaId: number, nombre: string) {
  return {
    Id: id,
    CooperativaId: cooperativaId,
    Nombre: nombre,
    Descripcion: 'Grupo de prueba',
    Color: '#0ea5e9',
    Estado: 'Activo',
    CreatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function busRemoto(id: number, numero: string, placa: string, grupoId: number | null = null) {
  return {
    Id: id,
    CooperativaId: 3,
    Numero: numero,
    Placa: placa,
    TotalAsientos: 40,
    MarcaChasis: 'Mercedes-Benz',
    MarcaCarroceria: 'Marcopolo',
    Anio: 2024,
    Propietario: '',
    PlantillaId: null,
    FotoUrl: '',
    Estructura: 'UnPiso',
    Estado: 'Activo',
    GrupoId: grupoId,
    CreatedAt: '2026-01-01T00:00:00.000Z',
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  estado.user = { email: 'cooperativa.demo@boleteria-demo.com', cooperativaId: 3 }
  estado.grupos.length = 0
  estado.buses.length = 0
  estado.cooperativas.length = 0
  estado.frecuencias.length = 0
  estado.hojasRuta.length = 0
  estado.celdasHoja.length = 0
  estado.usuariosRemotos.length = 0
  estado.eqCalls.length = 0
  estado.inCalls.length = 0
  estado.updates.length = 0
  estado.inserciones.length = 0
  vi.mocked(supabase.from).mockClear()
})

describe('useOperacionRemota', () => {
  it('registra la cooperativa real de la sesión sin convertir el id 3 en 1', () => {
    const operacion = useOperacionStore()
    const { sincronizarCooperativa } = useOperacionRemota()

    expect(sincronizarCooperativa()).toBe(3)
    expect(operacion.obtenerCooperativa(3)).toMatchObject({
      id: 3,
      nombre: 'Cooperativa Demo Boletería',
      ruc: '1799999999001',
      email: 'soporte@boleteria-demo.com',
      colorPrimario: '#1e40af',
      colorSecundario: '#3b82f6',
      estado: 'Activa',
    })
    expect(operacion.obtenerCooperativa(1)?.nombre).toBe('Cooperativa Demo Boletería')
  })

  it('crea la cooperativa en Supabase y devuelve su Id real', async () => {
    const { crearCooperativaRemota, error } = useOperacionRemota()

    const id = await crearCooperativaRemota({
      nombre: 'Cooperativa Nueva',
      ruc: '17-91234567-001',
      telefono: '02 555 0101',
      direccion: 'Av. Amazonas',
      email: 'contacto@nueva.ec',
    })

    expect(id).toBe(500)
    expect(error.value).toBe('')
    expect(supabase.from).toHaveBeenCalledWith('Cooperativas')
    expect(estado.cooperativas[0]).toMatchObject({
      Id: 500,
      Nombre: 'Cooperativa Nueva',
      Ruc: '1791234567001',
      Telefono: '02 555 0101',
      Direccion: 'Av. Amazonas',
      Email: 'contacto@nueva.ec',
      Estado: 'Activa',
    })
  })

  it('sincroniza solo grupos y buses de la cooperativa indicada', async () => {
    const operacion = useOperacionStore()
    estado.grupos.push(
      grupoRemoto(31, 3, 'Urbano'),
      grupoRemoto(11, 1, 'Grupo ajeno'),
    )
    estado.buses.push(
      busRemoto(101, 'DEMO-01', 'TST-001', 31),
      busRemoto(102, 'DEMO-02', 'TST-002'),
      { ...busRemoto(999, '999', 'XXX-999'), CooperativaId: 1 },
    )

    const { sincronizarGruposYBuses, error } = useOperacionRemota()
    const ok = await sincronizarGruposYBuses(3)

    expect(ok).toBe(true)
    expect(error.value).toBe('')
    expect(supabase.from).toHaveBeenCalledWith('GruposBuses')
    expect(supabase.from).toHaveBeenCalledWith('Buses')
    expect(estado.eqCalls.filter(([columna, valor]) => columna === 'CooperativaId' && valor === 3))
      .toHaveLength(2)

    expect(operacion.buses.filter((bus) => bus.cooperativaId === 3).map((bus) => bus.numero))
      .toEqual(['DEMO-01', 'DEMO-02'])
    expect(operacion.buses.find((bus) => bus.id === 101)).toMatchObject({
      numero: 'DEMO-01',
      placa: 'TST-001',
      grupoId: 31,
      cooperativaId: 3,
    })
    // Los buses semilla de la cooperativa 1 se conservan.
    expect(operacion.buses.some((bus) => bus.cooperativaId === 1 && bus.numero === '101'))
      .toBe(true)
    expect(operacion.buses.some((bus) => bus.numero === '999')).toBe(false)

    expect(operacion.grupos.find((grupo) => grupo.id === 31)?.nombre).toBe('Urbano')
    expect(operacion.grupos.some((grupo) => grupo.nombre === 'Grupo ajeno')).toBe(false)
    expect(operacion.grupos.some((grupo) => grupo.nombre === 'Flota Interprovincial')).toBe(true)
  })

  it('sincroniza solo las frecuencias reales de la cooperativa indicada', async () => {
    const operacion = useOperacionStore()
    estado.frecuencias.push(
      {
        Id: 41,
        CooperativaId: 3,
        GrupoId: 31,
        CiudadOrigen: 'Quito',
        CiudadDestino: 'Latacunga',
        ProvinciaOrigen: 'Pichincha',
        CantonOrigen: 'Quito',
        ProvinciaDestino: 'Cotopaxi',
        CantonDestino: 'Latacunga',
        HoraSalida: '08:00:00',
        DiasOperacion: ['Lunes'],
        EsDirecto: false,
        Paradas: [{ Ciudad: 'Machachi' }],
        ResolucionAnt: 'ANT-3',
        TarifaBase: 5,
        Activa: true,
        CreatedAt: '2026-01-01T00:00:00.000Z',
      },
      { Id: 42, CooperativaId: 1, GrupoId: 31, HoraSalida: '09:00:00', Activa: true },
    )

    const { sincronizarFrecuencias, error } = useOperacionRemota()
    const ok = await sincronizarFrecuencias(3)

    expect(ok).toBe(true)
    expect(error.value).toBe('')
    expect(supabase.from).toHaveBeenCalledWith('Frecuencias')
    expect(estado.eqCalls).toContainEqual(['CooperativaId', 3])

    expect(operacion.frecuencias.filter((f) => f.cooperativaId === 3)).toHaveLength(1)
    expect(operacion.frecuencias.find((f) => f.id === 41)).toMatchObject({
      cooperativaId: 3,
      grupoId: 31,
      cantonOrigen: 'Quito',
      cantonDestino: 'Latacunga',
      horaSalida: '08:00',
      diasOperacion: ['Lunes'],
      paradas: ['Machachi'],
      tarifaBase: 5,
      activa: true,
    })
    // Las frecuencias semilla de la cooperativa 1 no se tocan y la ajena no se copia.
    expect(operacion.frecuencias.filter((f) => f.cooperativaId === 1)).toHaveLength(8)
    expect(operacion.frecuencias.some((f) => f.id === 42)).toBe(false)
  })

  it('permite desasignar un bus enviando GrupoId null y vuelve a sincronizar', async () => {
    const operacion = useOperacionStore()
    estado.grupos.push(grupoRemoto(31, 3, 'Urbano'))
    estado.buses.push(busRemoto(101, 'DEMO-01', 'TST-001', 31))

    const { sincronizarGruposYBuses, asignarBusAGrupoRemoto } = useOperacionRemota()
    await sincronizarGruposYBuses(3)

    const ok = await asignarBusAGrupoRemoto(101, null, 3)

    expect(ok).toBe(true)
    expect(estado.updates).toContainEqual({ tabla: 'Buses', valores: { GrupoId: null } })
    expect(estado.buses.find((bus) => bus.Id === 101)?.GrupoId).toBeNull()
    expect(operacion.buses.find((bus) => bus.id === 101)?.grupoId).toBeNull()
  })

  it('rechaza asignar a un bus un grupo de otra cooperativa', async () => {
    const { sincronizarGruposYBuses, asignarBusAGrupoRemoto, error } = useOperacionRemota()
    estado.grupos.push(grupoRemoto(31, 3, 'Urbano'), grupoRemoto(99, 4, 'Grupo ajeno'))
    estado.buses.push(busRemoto(101, 'DEMO-01', 'TST-001'))
    await sincronizarGruposYBuses(3)
    await sincronizarGruposYBuses(4)

    const ok = await asignarBusAGrupoRemoto(101, 99, 3)

    expect(ok).toBe(false)
    expect(error.value).toContain('no pertenece a la cooperativa del bus')
    expect(estado.updates).toEqual([])
  })

  it('rechaza asignar a una frecuencia un grupo de otra cooperativa', async () => {
    const { sincronizarGruposYBuses, sincronizarFrecuencias, asignarFrecuenciaAGrupoRemoto, error } =
      useOperacionRemota()
    estado.grupos.push(grupoRemoto(31, 3, 'Urbano'), grupoRemoto(99, 4, 'Grupo ajeno'))
    estado.frecuencias.push({ Id: 41, CooperativaId: 3, GrupoId: 31, Activa: true })
    await sincronizarGruposYBuses(3)
    await sincronizarGruposYBuses(4)
    await sincronizarFrecuencias(3)

    const ok = await asignarFrecuenciaAGrupoRemoto(41, 99, 3)

    expect(ok).toBe(false)
    expect(error.value).toContain('no pertenece a la cooperativa de la frecuencia')
    expect(estado.updates).toEqual([])
  })

  it('crea un grupo remoto para la cooperativa de la sesión', async () => {
    const operacion = useOperacionStore()
    const { crearGrupoRemoto } = useOperacionRemota()

    const creado = await crearGrupoRemoto(3, {
      nombre: 'Nuevo grupo',
      descripcion: 'Prueba',
      color: '#f59e0b',
    })

    expect(creado).toMatchObject({ nombre: 'Nuevo grupo', cooperativaId: 3 })
    expect(estado.grupos.some((g) => g.Nombre === 'Nuevo grupo' && g.CooperativaId === 3))
      .toBe(true)
    expect(operacion.grupos.some((g) => g.nombre === 'Nuevo grupo' && g.cooperativaId === 3))
      .toBe(true)
  })

  it('bloquea la eliminación de un grupo que todavía tiene buses', async () => {
    const operacion = useOperacionStore()
    estado.grupos.push(grupoRemoto(31, 3, 'Urbano'))
    estado.buses.push(busRemoto(101, 'DEMO-01', 'TST-001', 31))

    const { sincronizarGruposYBuses, eliminarGrupoRemoto, error } = useOperacionRemota()
    await sincronizarGruposYBuses(3)

    const bloqueado = await eliminarGrupoRemoto(31, 3)
    expect(bloqueado).toBe(false)
    expect(error.value).toContain('buses asignados')
    expect(estado.grupos.some((g) => g.Id === 31)).toBe(true)

    estado.buses[0].GrupoId = null
    await sincronizarGruposYBuses(3)
    const eliminado = await eliminarGrupoRemoto(31, 3)
    expect(eliminado).toBe(true)
    expect(operacion.grupos.some((g) => g.id === 31)).toBe(false)
  })

  it('cuenta las dependencias remotas y marca como bloqueantes buses, grupos, frecuencias y hojas', async () => {
    estado.buses.push(busRemoto(101, 'DEMO-01', 'TST-001'))
    estado.grupos.push(grupoRemoto(31, 3, 'Urbano'))
    estado.frecuencias.push({ Id: 1, CooperativaId: 3, Activa: true })
    estado.hojasRuta.push({ Id: 1, CooperativaId: 3, Estado: 'Publicada' })
    estado.usuariosRemotos.push({ Id: 'auth-1', CooperativaId: 3 })

    const { consultarDependenciasCooperativa, dependenciasBloqueantes, error } =
      useOperacionRemota()
    const resumen = await consultarDependenciasCooperativa(3)

    expect(resumen).toEqual({
      buses: 1,
      grupos: 1,
      frecuencias: 1,
      hojasRuta: 1,
      usuarios: 1,
    })
    expect(error.value).toBe('')
    expect(dependenciasBloqueantes(resumen!)).toEqual([
      '1 bus(es) registrado(s)',
      '1 grupo(s) operativo(s)',
      '1 frecuencia(s) activa(s)',
      '1 hoja(s) de ruta',
    ])
  })

  it('no considera bloqueantes los usuarios y permite borrar una cooperativa sin operación', async () => {
    estado.usuariosRemotos.push({ Id: 'auth-1', CooperativaId: 3 })
    estado.cooperativas.push({ Id: 3, Nombre: 'Cooperativa Demo Boletería' })

    const {
      consultarDependenciasCooperativa,
      dependenciasBloqueantes,
      eliminarCooperativaRemota,
    } = useOperacionRemota()
    const resumen = await consultarDependenciasCooperativa(3)

    expect(dependenciasBloqueantes(resumen!)).toEqual([])
    expect(await eliminarCooperativaRemota(3)).toBe(true)
    expect(estado.cooperativas.some((c) => c.Id === 3)).toBe(false)
  })

  it('sin sesión no fuerza el id 1 cuando se indica explícitamente otro id', () => {
    const operacion = useOperacionStore()
    estado.user = null
    const { sincronizarCooperativa } = useOperacionRemota()

    expect(sincronizarCooperativa(3)).toBe(3)
    expect(operacion.obtenerCooperativa(3)?.nombre).toBe('Cooperativa Demo Boletería')

    operacion.cooperativas = []
    expect(sincronizarCooperativa()).toBe(1)
    expect(operacion.obtenerCooperativa(1)?.nombre).toBe('Cooperativa Demo Boletería')
  })

  it('aplica al catálogo local los colores y el logo guardados en Supabase', async () => {
    const operacion = useOperacionStore()
    estado.cooperativas.push({
      Id: 3,
      Nombre: 'Cooperativa Remota',
      Ruc: '1799999999001',
      LogoUrl: 'logo-remoto.png',
      ColorPrimario: '#ff0000',
      ColorSecundario: '#00ff00',
      Telefono: '02 111 2222',
      Direccion: 'Av. Remota',
      Email: 'hola@remota.ec',
    })

    const { sincronizarIdentidadCooperativa } = useOperacionRemota()
    expect(await sincronizarIdentidadCooperativa()).toBe(true)
    expect(operacion.obtenerCooperativa(3)).toMatchObject({
      nombre: 'Cooperativa Remota',
      logoUrl: 'logo-remoto.png',
      colorPrimario: '#ff0000',
      colorSecundario: '#00ff00',
      telefono: '02 111 2222',
      direccion: 'Av. Remota',
      email: 'hola@remota.ec',
    })
  })

  it('persiste en Supabase los colores editados en Perfil de Cooperativa', async () => {
    const { actualizarIdentidadCooperativaRemoto } = useOperacionRemota()

    const ok = await actualizarIdentidadCooperativaRemoto(3, {
      nombre: 'Renombrada',
      colorPrimario: '#123456',
      colorSecundario: '#abcdef',
      logoUrl: 'nuevo-logo.png',
    })

    expect(ok).toBe(true)
    const actualizacion = estado.updates.find((item) => item.tabla === 'Cooperativas')
    expect(actualizacion?.valores).toMatchObject({
      Nombre: 'Renombrada',
      ColorPrimario: '#123456',
      ColorSecundario: '#abcdef',
      LogoUrl: 'nuevo-logo.png',
    })
  })

  it('sincroniza hojas y celdas reales de la cooperativa sin mezclar otras', async () => {
    const operacion = useOperacionStore()
    estado.hojasRuta.push(
      {
        Id: 71,
        CooperativaId: 3,
        GrupoId: 31,
        FechaInicio: '2026-12-01',
        Dias: 2,
        Estado: 'Publicada',
        CreadaPor: 'admin@test.ec',
        CreatedAt: '2026-01-01T00:00:00.000Z',
      },
      { Id: 72, CooperativaId: 1, GrupoId: 1, FechaInicio: '2026-12-01', Estado: 'Borrador' },
    )
    estado.celdasHoja.push(
      {
        Id: 1,
        HojaRutaId: 71,
        FrecuenciaId: 41,
        Fecha: '2026-12-01',
        BusId: 101,
        Manual: true,
        Descanso: false,
        Iniciada: true,
      },
      { Id: 2, HojaRutaId: 72, FrecuenciaId: 41, Fecha: '2026-12-01', BusId: 999 },
    )

    const { sincronizarHojasRuta, error } = useOperacionRemota()
    expect(await sincronizarHojasRuta(3)).toBe(true)
    expect(error.value).toBe('')
    expect(estado.inCalls).toContainEqual(['HojaRutaId', [71]])

    expect(operacion.hojas.find((hoja) => hoja.id === 71)).toMatchObject({
      cooperativaId: 3,
      grupoId: 31,
      fechaInicio: '2026-12-01',
      dias: 2,
      estado: 'Publicada',
      celdas: [
        {
          frecuenciaId: 41,
          fecha: '2026-12-01',
          busId: 101,
          manual: true,
          descanso: false,
          iniciada: true,
        },
      ],
    })
    expect(operacion.hojas.some((hoja) => hoja.id === 72)).toBe(false)
  })

  it('guarda hoja, celdas, estado y celda iniciada con las columnas del esquema', async () => {
    const hoja: HojaRutaAutomatizada = {
      id: 71,
      cooperativaId: 3,
      grupoId: 31,
      fechaInicio: '2026-12-01',
      dias: 1,
      estado: 'Borrador',
      celdas: [
        {
          frecuenciaId: 41,
          fecha: '2026-12-01',
          busId: 101,
          manual: false,
          descanso: false,
          iniciada: false,
        },
      ],
      descansos: [],
      incidentes: [],
      creadaPor: 'admin@test.ec',
      createdAt: '2026-01-01T00:00:00.000Z',
    }

    const remoto = useOperacionRemota()
    expect(await remoto.guardarHojaRemota(hoja)).toBe(true)
    expect(estado.inserciones.find((item) => item.tabla === 'HojasRutaAutomatizadas')?.filas[0])
      .toMatchObject({
        Id: 71,
        CooperativaId: 3,
        GrupoId: 31,
        FechaInicio: '2026-12-01',
        Dias: 1,
        Estado: 'Borrador',
        CreadaPor: 'admin@test.ec',
      })
    expect(estado.inserciones.find((item) => item.tabla === 'CeldasHojaRuta')?.filas[0])
      .toMatchObject({
        HojaRutaId: 71,
        FrecuenciaId: 41,
        Fecha: '2026-12-01',
        BusId: 101,
        Manual: false,
        Descanso: false,
        Iniciada: false,
      })

    expect(await remoto.actualizarEstadoHojaRemota(71, 'Publicada')).toBe(true)
    expect(estado.updates).toContainEqual({
      tabla: 'HojasRutaAutomatizadas',
      valores: { Estado: 'Publicada' },
    })

    expect(
      await remoto.actualizarCeldaRemota(71, 41, '2026-12-01', {
        busId: 102,
        manual: true,
        iniciada: true,
      }),
    ).toBe(true)
    expect(estado.updates).toContainEqual({
      tabla: 'CeldasHojaRuta',
      valores: { BusId: 102, Manual: true, Iniciada: true },
    })
    expect(estado.eqCalls).toContainEqual(['HojaRutaId', 71])
    expect(estado.eqCalls).toContainEqual(['FrecuenciaId', 41])

    expect(await remoto.eliminarHojaRemota(71)).toBe(true)
  })
})
