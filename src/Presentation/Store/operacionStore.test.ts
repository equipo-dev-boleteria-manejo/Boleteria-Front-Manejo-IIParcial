// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { renumerarAsientos, useOperacionStore } from './operacionStore'
import type { CeldaPlantilla, CooperativaOperativa } from '../../Domain/Entities/Operacion'

const GRUPO = 1
const FECHA = '2026-11-29' // Domingo: aun así se programa todos los días.

describe('operacionStore - hoja de ruta automatizada', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('genera una celda por frecuencia activa y por fecha, sin omitir días de operación', () => {
    const store = useOperacionStore()
    const activas = store.frecuenciasDeGrupo(GRUPO).filter((f) => f.activa)
    const hoja = store.crearHojaAutomatizada(GRUPO, FECHA, 3, 'operador@demo.ec')

    expect(hoja.estado).toBe('Borrador')
    expect(hoja.celdas).toHaveLength(activas.length * 3)
    for (const fecha of [FECHA, store.sumarDias(FECHA, 1), store.sumarDias(FECHA, 2)]) {
      expect(hoja.celdas.filter((celda) => celda.fecha === fecha)).toHaveLength(activas.length)
    }
  })

  it('aplica rotación diagonal N+2 con exactamente 2 descansos por día', () => {
    const store = useOperacionStore()
    const dias = 8
    const hoja = store.crearHojaAutomatizada(GRUPO, FECHA, dias, 'operador@demo.ec')
    const rotacion = store.todosBusesDeGrupo(GRUPO).filter((bus) => bus.estado === 'Activo')
    const requeridos = store.frecuenciasDeGrupo(GRUPO).filter((f) => f.activa).length + 2
    const busesRotacion = rotacion.slice(0, requeridos)

    expect(hoja.descansos).toHaveLength(dias * 2)

    const dia0 = FECHA
    const dia1 = store.sumarDias(FECHA, 1)
    const primeraFrecuencia = hoja.celdas.find((celda) => celda.fecha === dia0)!
    const segundaFrecuencia = hoja.celdas.find(
      (celda) => celda.fecha === dia1 && celda.frecuenciaId === primeraFrecuencia.frecuenciaId,
    )!

    expect(primeraFrecuencia.busId).toBe(busesRotacion[0].id)
    expect(segundaFrecuencia.busId).toBe(busesRotacion[1].id)

    for (let indice = 0; indice < dias; indice += 1) {
      const fecha = store.sumarDias(FECHA, indice)
      expect(store.busesEnDescanso(hoja.id, fecha)).toHaveLength(2)
    }

    busesRotacion.forEach((bus) => {
      const descansos = (hoja.descansos ?? []).filter(
        (descanso) =>
          descanso.busId === bus.id &&
          FECHA <= descanso.fecha &&
          descanso.fecha <= store.sumarDias(FECHA, dias - 1),
      )
      expect(descansos).toHaveLength(2)
    })
  })

  it('mueve cada frecuencia al siguiente bus de la rotación día a día', () => {
    const store = useOperacionStore()
    const activas = store
      .frecuenciasDeGrupo(GRUPO, 1)
      .filter((f) => f.activa)
      .sort((a, b) => a.horaSalida.localeCompare(b.horaSalida))
    const rotacion = store
      .todosBusesDeGrupo(GRUPO, 1)
      .filter((bus) => bus.estado === 'Activo')
      .slice(0, activas.length + 2)
    const hoja = store.crearHojaAutomatizada(GRUPO, FECHA, 3, 'operador@demo.ec')
    const dia1 = store.sumarDias(FECHA, 1)
    const busDe = (frecuenciaId: number, fecha: string) =>
      hoja.celdas.find((celda) => celda.fecha === fecha && celda.frecuenciaId === frecuenciaId)?.busId

    // Día 1: la primera frecuencia usa el primer bus de la rotación.
    expect(busDe(activas[0].id, FECHA)).toBe(rotacion[0].id)
    // Día 2: esa misma frecuencia pasa al segundo bus.
    expect(busDe(activas[0].id, dia1)).toBe(rotacion[1].id)
    // Día 2: la segunda frecuencia toma el tercer bus (movimiento diagonal).
    expect(busDe(activas[1].id, dia1)).toBe(rotacion[2].id)
    // Día 3: vuelve a desplazarse una posición.
    expect(busDe(activas[0].id, store.sumarDias(FECHA, 2))).toBe(rotacion[2].id)
  })

  it('exige N+2 buses activos en el grupo', () => {
    const store = useOperacionStore()
    // El grupo 2 tiene 2 frecuencias activas y solo 2 buses activos.
    expect(() => store.crearHojaAutomatizada(2, FECHA, 3, 'operador@demo.ec')).toThrow(
      /al menos 4 buses activos/,
    )
  })

  it('el reemplazo manual registra un incidente informativo y reubica el descanso', () => {
    const store = useOperacionStore()
    const hoja = store.crearHojaAutomatizada(GRUPO, FECHA, 3, 'operador@demo.ec')
    const celda = hoja.celdas.find((item) => item.fecha === FECHA)!
    const busOriginal = celda.busId!
    const descansosAntes = store.busesEnDescanso(hoja.id, FECHA)
    const busEnDescanso = descansosAntes[0]

    store.reemplazarBusEnCelda(hoja.id, celda.frecuenciaId, FECHA, busEnDescanso, {
      registradoPor: 'operador@demo.ec',
      motivo: 'Reemplazo por prueba',
    })

    const actualizada = store.hojas.find((item) => item.id === hoja.id)!
    const celdaActual = actualizada.celdas.find(
      (item) => item.fecha === FECHA && item.frecuenciaId === celda.frecuenciaId,
    )!
    expect(celdaActual.busId).toBe(busEnDescanso)
    expect(celdaActual.manual).toBe(true)

    const descansosDespues = store.busesEnDescanso(hoja.id, FECHA)
    expect(descansosDespues).toHaveLength(2)
    expect(descansosDespues).not.toContain(busEnDescanso)
    expect(descansosDespues).toContain(busOriginal)

    const incidentes = store.incidentesDeHoja(hoja.id)
    expect(incidentes).toHaveLength(1)
    expect(incidentes[0]).toMatchObject({
      tipo: 'Reemplazo',
      busAfectadoId: busOriginal,
      busReemplazoId: busEnDescanso,
      motivo: 'Reemplazo por prueba',
    })
  })

  it('poner un bus en parada es informativo: no altera la matriz ni la rotación', () => {
    const store = useOperacionStore()
    const hoja = store.crearHojaAutomatizada(GRUPO, FECHA, 3, 'operador@demo.ec')
    const celda = hoja.celdas.find((item) => item.fecha === FECHA)!
    const busId = celda.busId!

    store.ponerBusEnParada(busId, {
      hojaId: hoja.id,
      fecha: FECHA,
      motivo: 'Revisión mecánica',
      registradoPor: 'operador@demo.ec',
    })

    expect(store.buses.find((bus) => bus.id === busId)?.estado).toBe('Mantenimiento')
    expect(
      store.hojas
        .find((item) => item.id === hoja.id)!
        .celdas.find((item) => item.fecha === FECHA && item.frecuenciaId === celda.frecuenciaId)?.busId,
    ).toBe(busId)
    expect(store.incidentesDeHoja(hoja.id)[0]).toMatchObject({
      tipo: 'Mantenimiento',
      busAfectadoId: busId,
      busReemplazoId: null,
    })

    store.reactivarBus(busId)
    expect(store.buses.find((bus) => bus.id === busId)?.estado).toBe('Activo')
  })

  it('respeta la transición Borrador → Guardada → Publicada y bloquea la hoja publicada', () => {
    const store = useOperacionStore()
    const hoja = store.crearHojaAutomatizada(GRUPO, FECHA, 3, 'operador@demo.ec')

    expect(() => store.cambiarEstadoHoja(hoja.id, 'Publicada')).toThrow(/debe guardarse/)
    store.cambiarEstadoHoja(hoja.id, 'Guardada')
    store.cambiarEstadoHoja(hoja.id, 'Publicada')

    expect(() => store.cambiarEstadoHoja(hoja.id, 'Borrador')).toThrow(/no puede modificarse/)
    expect(() =>
      store.reemplazarBusEnCelda(hoja.id, hoja.celdas[0].frecuenciaId, FECHA, hoja.celdas[1].busId),
    ).toThrow(/no admite cambios/)
  })

  it('solo habilita venta cuando existe hoja publicada con bus en la celda', () => {
    const store = useOperacionStore()
    expect(store.ventaHabilitada(GRUPO, FECHA, 1)).toBe(false)

    const hoja = store.crearHojaAutomatizada(GRUPO, FECHA, 3, 'operador@demo.ec')
    expect(store.ventaHabilitada(GRUPO, FECHA, 1)).toBe(false)
    expect(store.ventaHabilitada(GRUPO, store.sumarDias(FECHA, 9), 1)).toBe(false)

    store.cambiarEstadoHoja(hoja.id, 'Guardada')
    expect(store.ventaHabilitada(GRUPO, FECHA, hoja.celdas[0].frecuenciaId)).toBe(false)
    expect(store.ventaHabilitada(null, FECHA, null)).toBe(false)

    store.cambiarEstadoHoja(hoja.id, 'Publicada')
    expect(store.ventaHabilitada(GRUPO, FECHA, hoja.celdas[0].frecuenciaId)).toBe(true)
    expect(store.ventaHabilitada(GRUPO, FECHA, 9999)).toBe(false)
    // Sin grupo explícito se acepta la cobertura de cualquier hoja publicada.
    expect(store.ventaHabilitada(null, FECHA, null)).toBe(true)
  })
})

describe('operacionStore - plantillas con gradas', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('cuenta y numera las gradas como asientos vendibles', () => {
    const store = useOperacionStore()
    const celdas: CeldaPlantilla[] = [
      { fila: 1, columna: 1, piso: 1, tipo: 'Asiento', tipoAsiento: 'Normal' },
      { fila: 1, columna: 2, piso: 1, tipo: 'Grada', tipoAsiento: 'Normal' },
      { fila: 2, columna: 1, piso: 1, tipo: 'Vacio', tipoAsiento: 'Normal' },
    ]

    renumerarAsientos(celdas)

    expect(celdas.map((celda) => celda.numero)).toEqual([1, 2, undefined])
    const plantilla = store.crearPlantilla({
      cooperativaId: 1,
      nombre: 'Con grada',
      filas: 2,
      columnas: 2,
      pisos: 1,
      celdas,
    })
    expect(store.totalAsientosPlantilla(plantilla)).toBe(2)
  })
})

describe('operacionStore - plantillas base reutilizables', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('siembra tres plantillas globales una sola vez', () => {
    const store = useOperacionStore()
    const base = store.plantillas.filter((plantilla) => plantilla.cooperativaId === 0)

    expect(base.map((plantilla) => plantilla.nombre)).toEqual([
      'Sin baño',
      'Con baño al fondo',
      'Puerta al medio',
    ])
    expect(base).toHaveLength(3)
  })

  it('agrega las plantillas base a un localStorage que no las tenía sin duplicarlas', () => {
    localStorage.setItem(
      'boleteria_operacion_v1',
      JSON.stringify({
        plantillas: [
          {
            id: 1,
            cooperativaId: 1,
            nombre: 'Plantilla legacy',
            filas: 2,
            columnas: 2,
            pisos: 1,
            celdas: [],
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      }),
    )
    setActivePinia(createPinia())

    const store = useOperacionStore()
    const base = store.plantillas.filter((plantilla) => plantilla.cooperativaId === 0)
    expect(base.map((plantilla) => plantilla.nombre)).toEqual([
      'Sin baño',
      'Con baño al fondo',
      'Puerta al medio',
    ])
    expect(store.plantillas.filter((p) => p.nombre === 'Sin baño')).toHaveLength(1)
  })
})

describe('operacionStore - catálogo de cooperativas', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('siembra únicamente la cooperativa demo real', () => {
    const store = useOperacionStore()

    expect(store.cooperativas).toHaveLength(1)
    expect(store.cooperativas[0]).toMatchObject({
      id: 1,
      nombre: 'Cooperativa Demo Boletería',
      ruc: '1799999999001',
      telefono: '0999999999',
      email: 'soporte@boleteria-demo.com',
      colorPrimario: '#1e40af',
      colorSecundario: '#3b82f6',
      estado: 'Activa',
    })
  })

  it('migra el localStorage legacy y descarta duplicados por RUC', () => {
    const cooperativasLegacy: CooperativaOperativa[] = [
      {
        id: 1,
        nombre: 'Cooperativa Interandina',
        ruc: '1791234567001',
        telefono: '02 555 0101',
        direccion: 'Av. Amazonas',
        email: 'contacto@interandina.ec',
        logoUrl: '',
        colorPrimario: '#1e40af',
        colorSecundario: '#3b82f6',
        estado: 'Activa',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 2,
        nombre: 'Cooperativa Costanera',
        ruc: '0992345678001',
        telefono: '04 555 0202',
        direccion: 'Malecón 2000',
        email: 'contacto@costanera.ec',
        logoUrl: '',
        colorPrimario: '#0f766e',
        colorSecundario: '#14b8a6',
        estado: 'Activa',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 3,
        nombre: 'Cooperativa Demo Boletería',
        ruc: '1799999999001',
        telefono: '',
        direccion: '',
        email: 'soporte@boleteria-demo.com',
        logoUrl: '',
        colorPrimario: '#1e40af',
        colorSecundario: '#3b82f6',
        estado: 'Activa',
        createdAt: '2026-01-02T00:00:00.000Z',
      },
    ]
    localStorage.setItem('boleteria_operacion_v1', JSON.stringify({ cooperativas: cooperativasLegacy }))
    setActivePinia(createPinia())

    const store = useOperacionStore()

    expect(store.cooperativas).toHaveLength(1)
    expect(store.cooperativas[0]).toMatchObject({
      id: 1,
      nombre: 'Cooperativa Demo Boletería',
      ruc: '1799999999001',
      telefono: '0999999999',
      email: 'soporte@boleteria-demo.com',
      colorPrimario: '#1e40af',
      colorSecundario: '#3b82f6',
    })
  })
})

describe('operacionStore - catálogos globales persistentes', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('crea provincias con id slug único y las persiste', async () => {
    const store = useOperacionStore()
    const primera = store.crearProvincia('Aguas Verdes')
    const segunda = store.crearProvincia('Aguas Verdes')

    expect(primera.id).toBe('aguas-verdes')
    expect(segunda.id).toBe('aguas-verdes-2')
    expect(store.provincias.some((p) => p.id === primera.id)).toBe(true)

    await nextTick()
    const guardado = JSON.parse(localStorage.getItem('boleteria_operacion_v1') ?? '{}')
    expect(guardado.provincias).toEqual(expect.arrayContaining([primera, segunda]))
  })

  it('actualiza provincias y cantones y elimina la provincia con sus cantones', async () => {
    const store = useOperacionStore()
    const provincia = store.crearProvincia('Santa Elena')
    const canton = store.crearCanton(provincia.id, 'Salinas')

    expect(store.actualizarProvincia(provincia.id, { nombre: 'Santa Elena Norte' })).toMatchObject({
      nombre: 'Santa Elena Norte',
    })
    expect(store.actualizarCanton(canton.id, { nombre: 'La Libertad' })).toMatchObject({
      nombre: 'La Libertad',
      provinciaId: provincia.id,
    })

    await nextTick()
    expect(store.eliminarProvincia(provincia.id)).toBe(1)
    expect(store.provincias.some((p) => p.id === provincia.id)).toBe(false)
    expect(store.cantones.some((c) => c.id === canton.id)).toBe(false)

    await nextTick()
    const guardado = JSON.parse(localStorage.getItem('boleteria_operacion_v1') ?? '{}')
    expect(guardado.provincias.some((p: { id: string }) => p.id === provincia.id)).toBe(false)
    expect(guardado.cantones.some((c: { id: number }) => c.id === canton.id)).toBe(false)
  })
})
