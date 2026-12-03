import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useHistorialVentas } from './useHistorialVentas'
import type { IVentaHistorialRepository } from '../../Domain/Repositories/IVentaHistorialRepository'
import type { VentaHistorial } from '../../Domain/Entities/VentaHistorial'
import { EstadoVenta, MetodoPago } from '../../Domain/Constants/EstadosSistema'

function venta(overrides: Partial<VentaHistorial> = {}): VentaHistorial {
  return {
    id: 1,
    fecha: '2026-11-20T10:00:00.000Z',
    rutaId: 5,
    origen: 'Quito',
    destino: 'Guayaquil',
    total: 25,
    estado: EstadoVenta.APROBADA_PAGO,
    metodoPago: MetodoPago.EFECTIVO,
    vendedorId: 'vendedor-1',
    vendedorNombre: 'Ana Oficinista',
    aprobadoPorId: null,
    pasajeros: [
      {
        boletoId: 11,
        asientoId: 3,
        cedula: '1710000001',
        nombres: 'Juan',
        apellidos: 'Pérez',
        codigoQr: 'QR-11',
        codigoBarras: 'CB-11',
        estado: 'Emitido',
      },
    ],
    ...overrides,
  }
}

describe('useHistorialVentas', () => {
  let repository: IVentaHistorialRepository

  beforeEach(() => {
    repository = {
      listarHistorial: vi.fn().mockResolvedValue([]),
    }
  })

  it('inicia con estado limpio y KPIs en cero', () => {
    const historial = useHistorialVentas(repository)

    expect(historial.ventas.value).toEqual([])
    expect(historial.loading.value).toBe(false)
    expect(historial.error.value).toBeNull()
    expect(historial.totalVentas.value).toBe(0)
    expect(historial.montoTotal.value).toBe(0)
    expect(historial.totalAprobadas.value).toBe(0)
    expect(historial.totalPendientes.value).toBe(0)
    expect(historial.totalBoletos.value).toBe(0)
  })

  it('carga el historial de la cooperativa y calcula los KPIs', async () => {
    vi.mocked(repository.listarHistorial).mockResolvedValue([
      venta(),
      venta({
        id: 2,
        total: 15.5,
        estado: EstadoVenta.PENDIENTE,
        metodoPago: MetodoPago.TRANSFERENCIA,
        pasajeros: [],
      }),
    ])

    const historial = useHistorialVentas(repository)
    const resultado = await historial.cargarHistorial(7)

    expect(repository.listarHistorial).toHaveBeenCalledWith(7)
    expect(resultado).toHaveLength(2)
    expect(historial.ventas.value).toHaveLength(2)
    expect(historial.loading.value).toBe(false)
    expect(historial.totalVentas.value).toBe(2)
    expect(historial.montoTotal.value).toBe(40.5)
    expect(historial.totalAprobadas.value).toBe(1)
    expect(historial.totalPendientes.value).toBe(1)
    expect(historial.totalBoletos.value).toBe(1)
  })

  it('expone el error y deja de cargar cuando el repositorio falla', async () => {
    vi.mocked(repository.listarHistorial).mockRejectedValue(new Error('Supabase caído'))

    const historial = useHistorialVentas(repository)

    await expect(historial.cargarHistorial(3)).rejects.toThrow('Supabase caído')
    expect(historial.error.value).toBe('Supabase caído')
    expect(historial.loading.value).toBe(false)
    expect(historial.ventas.value).toEqual([])
  })

  it('usa un mensaje de respaldo si el error no trae texto', async () => {
    vi.mocked(repository.listarHistorial).mockRejectedValue({})

    const historial = useHistorialVentas(repository)

    await expect(historial.cargarHistorial()).rejects.toBeDefined()
    expect(historial.error.value).toBe('No se pudo cargar el historial de ventas.')
  })

  it('limpia el estado con limpiar()', async () => {
    vi.mocked(repository.listarHistorial).mockResolvedValue([venta()])
    const historial = useHistorialVentas(repository)
    await historial.cargarHistorial(1)

    historial.limpiar()

    expect(historial.ventas.value).toEqual([])
    expect(historial.error.value).toBeNull()
    expect(historial.loading.value).toBe(false)
  })
})
