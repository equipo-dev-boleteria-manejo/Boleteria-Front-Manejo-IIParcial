// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import HojaRutaPasajero from './HojaRutaPasajero.vue'

const mocks = vi.hoisted(() => ({
  feedback: { showError: vi.fn() },
  cargarHistorial: vi.fn(async (_cedula: string) => [] as unknown[]),
  boletos: [] as Record<string, unknown>[],
}))

vi.mock('../../Store/authStore', () => ({
  useAuthStore: () => ({ user: { cedula: '0926687856' } }),
}))

vi.mock('../../Composables/useFeedback', () => ({
  useFeedback: () => mocks.feedback,
}))

vi.mock('../../Composables/useTickets', async () => {
  const { computed, ref } = await import('vue')
  return {
    useTickets: () => {
      const boletos = ref(mocks.boletos)
      return {
        boletos,
        loading: ref(false),
        gruposPorVenta: computed(() => [
          {
            ventaId: 101,
            rutaId: 7,
            boletos: boletos.value,
            total: 25,
            estado: 'Emitido',
            creadoEn: 1,
          },
        ]),
        cargarHistorial: mocks.cargarHistorial,
      }
    },
  }
})

vi.mock('../../Composables/useRutas', async () => {
  const { ref } = await import('vue')
  return {
    useRutas: () => ({
      rutas: ref([]),
      buses: ref([]),
      frecuencias: ref([]),
      cargarRutas: vi.fn(async () => []),
      cargarBuses: vi.fn(async () => []),
      cargarFrecuencias: vi.fn(async () => []),
    }),
  }
})

vi.mock('../../Utils/configuracion', () => ({
  supabaseConfigurado: true,
  MENSAJE_SUPABASE_NO_CONFIGURADO: 'Supabase no configurado',
  obtenerMensajeError: (_error: unknown, fallback: string) => fallback,
}))

function stubs() {
  return {
    CardBase: {
      props: ['title', 'subtitle'],
      template: '<div><slot /></div>',
    },
    InputBase: {
      props: ['modelValue', 'id', 'label', 'type', 'inputmode', 'maxlength'],
      template: '<input :id="id" :type="type" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
    },
    ButtonBase: {
      template: '<button><slot /></button>',
    },
  }
}

async function montar() {
  setActivePinia(createPinia())
  const wrapper = shallowMount(HojaRutaPasajero, { global: { stubs: stubs() } })
  await flushPromises()
  return wrapper
}

describe('HojaRutaPasajero · itinerario del pasajero', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    mocks.boletos = [
      {
        id: 1,
        ventaId: 101,
        rutaId: 7,
        asientoId: 12,
        cedulaPasajero: '0926687856',
        nombresPasajero: 'Ana María',
        apellidosPasajero: 'Pérez López',
        precioFinal: 25,
        estado: 'Emitido',
        tipoPasajero: 'General',
        codigoBarras: 'BOL-123',
      },
    ]
  })

  it('carga los boletos de la cédula de la sesión y muestra la hoja de ruta', async () => {
    const wrapper = await montar()

    expect(mocks.cargarHistorial).toHaveBeenCalledWith('0926687856')
    expect(wrapper.text()).toContain('Venta #101')
    expect(wrapper.text()).toContain('Ana María Pérez López')
    expect(wrapper.text()).toContain('Asiento')
    expect(wrapper.text()).toContain('BOL-123')
  })

  it('rechaza una cédula vacía sin consultar el historial', async () => {
    const wrapper = await montar()
    mocks.cargarHistorial.mockClear()

    await wrapper.find('#hoja-cedula').setValue('abc')
    await wrapper.findAll('button')[0].trigger('click')
    await flushPromises()

    expect(mocks.cargarHistorial).not.toHaveBeenCalled()
    expect(mocks.feedback.showError).toHaveBeenCalledWith(
      'Ingresa la cédula del pasajero para consultar su hoja de ruta.',
    )
  })
})
