// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PublicidadFrecuencias from './PublicidadFrecuencias.vue'

const mocks = vi.hoisted(() => ({
  showError: vi.fn(),
  showSuccess: vi.fn(),
  cargarEstado: vi.fn(),
  alternarDestacada: vi.fn(),
  sincronizarFrecuencias: vi.fn(),
  esDestacada: vi.fn(),
  limite: null as any,
  cupoUsado: null as any,
  cupoDisponible: null as any,
  loading: null as any,
  error: null as any,
  frecuencias: [
    {
      id: 10,
      cooperativaId: 7,
      grupoId: 1,
      provinciaOrigen: 'Pichincha',
      cantonOrigen: 'Quito',
      provinciaDestino: 'Guayas',
      cantonDestino: 'Guayaquil',
      horaSalida: '08:00',
      diasOperacion: ['Lunes', 'Martes'],
      esDirecto: true,
      paradas: [],
      resolucionAnt: '',
      tarifaBase: 12.5,
      activa: true,
      createdAt: '',
    },
  ] as any[],
}))

vi.mock('../../Composables/useCooperativaActual', () => ({
  useCooperativaActual: () => ({
    esSuper: false,
    cooperativaId: { value: 7 },
    authStore: { user: { rol: 'admin' } },
    operacion: {
      frecuencias: mocks.frecuencias,
    },
  }),
}))

vi.mock('../../Composables/useFeedback', () => ({
  useFeedback: () => ({
    showError: mocks.showError,
    showSuccess: mocks.showSuccess,
  }),
}))

vi.mock('../../Composables/useVistaTema', () => ({
  useVistaTema: () => ({ value: { cabecera: '', antetitulo: '', descripcion: '' } }),
}))

vi.mock('../../Composables/useOperacionRemota', () => ({
  useOperacionRemota: () => ({
    sincronizarFrecuencias: mocks.sincronizarFrecuencias,
  }),
}))

vi.mock('../../Composables/usePublicidades', async () => {
  const { ref } = await import('vue')
  mocks.limite = ref(2)
  mocks.cupoUsado = ref(1)
  mocks.cupoDisponible = ref(1)
  mocks.loading = ref(false)
  mocks.error = ref('')
  return {
    usePublicidades: () => ({
      loading: mocks.loading,
      error: mocks.error,
      limite: mocks.limite,
      cupoUsado: mocks.cupoUsado,
      cupoDisponible: mocks.cupoDisponible,
      esDestacada: mocks.esDestacada,
      cargarEstado: mocks.cargarEstado,
      alternarDestacada: mocks.alternarDestacada,
    }),
  }
})

describe('PublicidadFrecuencias', () => {
  beforeEach(() => {
    mocks.showError.mockReset()
    mocks.showSuccess.mockReset()
    mocks.cargarEstado.mockReset()
    mocks.alternarDestacada.mockReset()
    mocks.sincronizarFrecuencias.mockReset()
    mocks.esDestacada.mockReset()
    mocks.limite.value = 2
    mocks.cupoUsado.value = 1
    mocks.cupoDisponible.value = 1
    mocks.loading.value = false
    mocks.error.value = ''
    mocks.esDestacada.mockReturnValue(false)
    mocks.cargarEstado.mockResolvedValue(undefined)
    mocks.sincronizarFrecuencias.mockResolvedValue(true)
    mocks.alternarDestacada.mockResolvedValue({ ok: true, destacada: true })
  })

  it('muestra el cupo y las frecuencias de la cooperativa', async () => {
    const wrapper = mount(PublicidadFrecuencias, { global: { stubs: { MetricCard: true } } })
    await flushPromises()

    expect(mocks.cargarEstado).toHaveBeenCalledWith(7)
    expect(wrapper.text()).toContain('Destacar frecuencias')
    expect(wrapper.text()).toContain('Quito → Guayaquil')
    expect(wrapper.text()).toContain('1 / 2')
  })

  it('alterna una frecuencia y muestra éxito', async () => {
    const wrapper = mount(PublicidadFrecuencias, { global: { stubs: { MetricCard: true } } })
    await flushPromises()

    const botonEstrella = wrapper.find('button[aria-label^="Destacar:"]')
    await botonEstrella.trigger('click')
    await flushPromises()

    expect(mocks.alternarDestacada).toHaveBeenCalledWith(7, 10)
    expect(mocks.showSuccess).toHaveBeenCalledWith(expect.stringContaining('ahora está destacada'))
  })

  it('muestra error claro cuando no se puede destacar por cupo', async () => {
    mocks.alternarDestacada.mockResolvedValue({
      ok: false,
      destacada: false,
      mensaje: 'Cupo agotado: ya usaste 2 de 2 publicidades disponibles.',
    })
    const wrapper = mount(PublicidadFrecuencias, { global: { stubs: { MetricCard: true } } })
    await flushPromises()

    await wrapper.find('button[aria-label^="Destacar:"]').trigger('click')
    await flushPromises()

    expect(mocks.showError).toHaveBeenCalledWith(
      'Cupo agotado: ya usaste 2 de 2 publicidades disponibles.',
    )
  })
})
