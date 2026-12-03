// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MisBoletos from './MisBoletos.vue'
import ActionButton from '../../Components/ActionButton.vue'
import { Boleto } from '../../../Domain/Entities/Boleto'
import { EstadoBoleto } from '../../../Domain/Constants/EstadosSistema'
import type { IVentaRepository } from '../../../Domain/Repositories/IVentaRepository'

const mocks = vi.hoisted(() => ({
  descargarHtml: vi.fn(),
  abrirComprobante: vi.fn(() => false),
  feedback: { showError: vi.fn() },
  ventaRepo: { obtenerVentaPorId: vi.fn() } as unknown as IVentaRepository,
}))

vi.mock('../../Utils/descargaBoleto', () => ({
  descargarBoletoComoHtml: mocks.descargarHtml,
  abrirComprobante: mocks.abrirComprobante,
}))

vi.mock('../../Utils/configuracion', () => ({
  supabaseConfigurado: true,
  MENSAJE_SUPABASE_NO_CONFIGURADO: 'Supabase no configurado',
  obtenerMensajeError: (_error: unknown, fallback: string) => fallback,
}))

vi.mock('../../Store/authStore', () => ({ useAuthStore: () => ({ user: { cedula: '' } }) }))
vi.mock('../../Composables/useFeedback', () => ({ useFeedback: () => mocks.feedback }))
vi.mock('../../Composables/useVistaTema', () => ({
  useVistaTema: () => ({
    borde: 'border-slate-200',
    boton: 'bg-blue-600',
    chip: 'bg-slate-100',
    acentoTexto: 'text-blue-600',
  }),
}))

vi.mock('../../Composables/useRutas', () => ({
  useRutas: () => ({
    rutas: { value: [] },
    buses: { value: [] },
    frecuencias: { value: [] },
    cargarRutas: vi.fn().mockResolvedValue(undefined),
    cargarBuses: vi.fn().mockResolvedValue(undefined),
    cargarFrecuencias: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('../../Composables/useTickets', async () => {
  const { computed: calcular, ref: crearRef } = await import('vue')
  return {
    useTickets: () => {
      const boletos = crearRef(boletoresDePrueba())
      return {
        boletos,
        loading: crearRef(false),
        gruposPorVenta: calcular(() => [
          {
            ventaId: 101,
            rutaId: 7,
            boletos: boletos.value,
            total: boletos.value.reduce((suma, boleto) => suma + boleto.precioFinal, 0),
            estado: 'Emitido',
            creadoEn: 1,
          },
        ]),
        totalBoletos: calcular(() => boletos.value.length),
        totalGastado: calcular(() => boletos.value.reduce((suma, boleto) => suma + boleto.precioFinal, 0)),
        cargarHistorial: vi.fn().mockResolvedValue(boletos.value),
      }
    },
  }
})

vi.mock('../../Utils/rutasDisponibles', () => ({
  construirRutasDisponibles: () => [
    {
      ruta: { id: 7 },
      frecuencia: null,
      bus: { numero: '101' },
      origen: 'Quito',
      destino: 'Guayaquil',
      fecha: '2026-06-15',
      horaSalida: '08:30',
      esDirecta: true,
      totalAsientos: 50,
      estructura: 'UnPiso',
      estado: 'Programada',
    },
  ],
}))

function boletoresDePrueba(): Boleto[] {
  const boleto = new Boleto(
    101,
    7,
    12,
    '0926687856',
    'Ana María',
    'Pérez López',
    25,
    undefined,
    EstadoBoleto.EMITIDO,
  )
  boleto.id = 1
  boleto.codigoBarras = 'BOL-2026-000123'
  return [boleto]
}

async function montar() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = shallowMount(MisBoletos, {
    props: { ventaRepo: mocks.ventaRepo },
    global: {
      plugins: [pinia],
      renderStubDefaultSlot: true,
      stubs: {
        TableBase: {
          template: '<div><slot /><slot name="footer" /><slot name="pagination" /></div>',
        },
      },
    },
  })
  await flushPromises()
  return wrapper
}

function botonDescargar(wrapper: Awaited<ReturnType<typeof montar>>) {
  const botones = wrapper.findAllComponents(ActionButton)
  const boton = botones.find((item) => item.props('label') === 'Descargar')
  expect(boton, 'debe existir un botón Descargar por boleto').toBeDefined()
  return boton!
}

describe('MisBoletos · descarga por boleto', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(mocks.abrirComprobante as unknown as ReturnType<typeof vi.fn>).mockReturnValue(false)
    ;(mocks.ventaRepo.obtenerVentaPorId as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(null)
  })

  it('muestra un botón Descargar por cada boleto', async () => {
    const wrapper = await montar()

    const descargas = wrapper.findAllComponents(ActionButton).filter((item) => item.props('label') === 'Descargar')
    expect(descargas).toHaveLength(1)
    expect(descargas[0].props('ariaLabel')).toContain('asiento 12')
  })

  it('genera un HTML imprimible con pasajero, ruta, bus, asiento, fecha/hora, total y estado', async () => {
    const wrapper = await montar()

    await botonDescargar(wrapper).trigger('click')
    await flushPromises()

    expect(mocks.ventaRepo.obtenerVentaPorId).toHaveBeenCalledWith(101)
    expect(mocks.abrirComprobante).not.toHaveBeenCalled()
    expect(mocks.descargarHtml).toHaveBeenCalledTimes(1)
    expect(mocks.descargarHtml).toHaveBeenCalledWith(
      expect.objectContaining({
        pasajero: 'Ana María Pérez López',
        cedula: '0926687856',
        ruta: 'Quito → Guayaquil',
        bus: 'Bus 101',
        asiento: 12,
        fechaHora: expect.stringContaining('08:30'),
        total: 25,
        estado: EstadoBoleto.EMITIDO,
        codigo: 'BOL-2026-000123',
      }),
    )
  })

  it('abre la URL del comprobante guardado en nueva pestaña y no genera el HTML', async () => {
    ;(mocks.ventaRepo.obtenerVentaPorId as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 101,
      comprobanteUrl: 'https://ejemplo.com/comprobante/101',
    })
    ;(mocks.abrirComprobante as unknown as ReturnType<typeof vi.fn>).mockReturnValue(true)
    const wrapper = await montar()

    await botonDescargar(wrapper).trigger('click')
    await flushPromises()

    expect(mocks.ventaRepo.obtenerVentaPorId).toHaveBeenCalledWith(101)
    expect(mocks.abrirComprobante).toHaveBeenCalledWith('https://ejemplo.com/comprobante/101')
    expect(mocks.descargarHtml).not.toHaveBeenCalled()
  })
})
