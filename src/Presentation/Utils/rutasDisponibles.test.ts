import { describe, expect, it } from 'vitest'
import { Bus } from '../../Domain/Entities/Bus'
import { Frecuencia, ParadaIntermedia } from '../../Domain/Entities/Frecuencia'
import { Ruta } from '../../Domain/Entities/Ruta'
import {
  asientosLibresPorRuta,
  construirRutasDisponibles,
  formatearHoraLlegada,
  tieneAsientosSuficientes,
  type RutaDisponible,
} from './rutasDisponibles'

function crearRutaDisponible(
  overrides: Partial<RutaDisponible> = {},
): RutaDisponible {
  const ruta = new Ruta(1, 1, '2099-01-01')
  ruta.id = 10
  ruta.horaSalida = '07:30'

  const frecuencia = new Frecuencia(
    1,
    'Quito',
    'Guayaquil',
    '07:30',
    'FRE-001',
  )
  frecuencia.id = 1

  const bus = new Bus(1, '01', 'ABC123', 30)
  bus.id = 1

  return {
    ruta,
    frecuencia,
    bus,
    origen: 'Quito',
    destino: 'Guayaquil',
    fecha: '2099-01-01',
    horaSalida: '07:30',
    esDirecta: true,
    totalAsientos: 30,
    estructura: 'UnPiso',
    estado: 'Programada',
    ...overrides,
  }
}

describe('utilidades de búsqueda pública', () => {
  it('descuenta los boletos emitidos y nunca devuelve asientos negativos', () => {
    const item = crearRutaDisponible({ totalAsientos: 4 })

    expect(asientosLibresPorRuta(item, {})).toBe(4)
    expect(asientosLibresPorRuta(item, { 10: 1 })).toBe(3)
    expect(asientosLibresPorRuta(item, { 10: 9 })).toBe(0)
  })

  it('exige disponibilidad mínima (>=): permite buses con capacidad igual o superior a los pasajeros', () => {
    const item = crearRutaDisponible({ totalAsientos: 3 })

    // 3 - 1 = 2 libres → sirve para 2 pasajeros.
    expect(tieneAsientosSuficientes(item, 2, { 10: 1 })).toBe(true)
    // 3 - 0 = 3 libres → también sirve para 2 pasajeros (>=).
    expect(tieneAsientosSuficientes(item, 2, { 10: 0 })).toBe(true)
    // 3 - 2 = 1 libre → insuficiente para 2 pasajeros.
    expect(tieneAsientosSuficientes(item, 2, { 10: 2 })).toBe(false)
    // 3 - 0 = 3 libres → insuficiente para 4 pasajeros.
    expect(tieneAsientosSuficientes(item, 4, { 10: 0 })).toBe(false)
  })

  it('muestra la hora de llegada registrada o la estima desde la duración', () => {
    expect(
      formatearHoraLlegada(
        crearRutaDisponible({ horaLlegada: '15:45:00', tiempoViajeMinutos: 60 }),
      ),
    ).toBe('15:45')

    expect(
      formatearHoraLlegada(
        crearRutaDisponible({ horaSalida: '22:30', tiempoViajeMinutos: 240 }),
      ),
    ).toBe('02:30 +1')

    expect(formatearHoraLlegada(crearRutaDisponible())).toBe('Por confirmar')
  })

  it('propaga salida, llegada y duración al construir las rutas disponibles', () => {
    const ruta = new Ruta(1, 1, '2099-01-01')
    ruta.id = 10
    ruta.horaSalida = '08:15:00'
    ruta.horaLlegada = '16:45:00'
    ruta.tiempoViajeMinutos = 510
    const frecuencia = new Frecuencia(
      1,
      'Quito',
      'Guayaquil',
      '08:15',
      'FRE-001',
    )
    frecuencia.id = 1
    const bus = new Bus(1, '01', 'ABC123', 30)
    bus.id = 1

    const [item] = construirRutasDisponibles([ruta], [frecuencia], [bus])

    expect(item.horaSalida).toBe('08:15:00')
    expect(item.horaLlegada).toBe('16:45:00')
    expect(item.tiempoViajeMinutos).toBe(510)
    expect(formatearHoraLlegada(item)).toBe('16:45')
  })

  it('expone las paradas de la frecuencia para la venta por tramos', () => {
    const ruta = new Ruta(1, 1, '2099-01-01')
    ruta.id = 10
    const frecuencia = new Frecuencia(1, 'Quito', 'Guayaquil', '07:30', 'FRE-001')
    frecuencia.id = 1
    frecuencia.establecerParadas([
      new ParadaIntermedia('Ambato', 1, 90),
      new ParadaIntermedia('Riobamba', 2, 180),
    ])
    const bus = new Bus(1, '01', 'ABC123', 30)
    bus.id = 1

    const [item] = construirRutasDisponibles([ruta], [frecuencia], [bus])

    expect(item.paradas?.map((parada) => parada.ciudad)).toEqual([
      'Ambato',
      'Riobamba',
    ])
  })
})
