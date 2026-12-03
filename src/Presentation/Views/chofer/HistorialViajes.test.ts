// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import HistorialViajes from './HistorialViajes.vue'
import { useAuthStore } from '../../Store/authStore'
import { useOperacionStore } from '../../Store/operacionStore'
import { Ruta } from '../../../Domain/Entities/Ruta'
import { EstadoRuta, RolUsuario } from '../../../Domain/Constants/EstadosSistema'

const ID_CHOFER = 'chofer-historial'

const mocks = vi.hoisted(() => ({
  rutas: { value: [] as Ruta[] },
  cargarRutas: vi.fn(async () => [] as Ruta[]),
  feedback: { showError: vi.fn() },
  remoto: { sincronizarHojasRuta: vi.fn(async () => true) },
}))

vi.mock('../../Composables/useRutas', () => ({
  useRutas: () => ({ rutas: mocks.rutas, cargarRutas: mocks.cargarRutas }),
}))
vi.mock('../../Composables/useFeedback', () => ({
  useFeedback: () => mocks.feedback,
}))
vi.mock('../../Composables/useOperacionRemota', () => ({
  useOperacionRemota: () => mocks.remoto,
}))
vi.mock('../../Utils/configuracion', () => ({ supabaseConfigurado: false }))

function stubs() {
  return {
    CardBase: {
      props: ['title', 'subtitle'],
      template: '<div><slot /></div>',
    },
    InputBase: {
      props: ['modelValue', 'id', 'label', 'type'],
      template: '<input :id="id" :type="type" :value="modelValue" />',
    },
    ButtonBase: {
      template: '<button><slot /></button>',
    },
  }
}

async function montar(iniciada: boolean) {
  const pinia = createPinia()
  setActivePinia(pinia)

  const auth = useAuthStore()
  auth.user = {
    id: ID_CHOFER,
    email: 'chofer.historial@boleteria-demo.com',
    rol: RolUsuario.CHOFER,
    cooperativaId: 1,
    nombre: 'Chofer Histórico',
  }

  const operacion = useOperacionStore()
  const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const hoja = operacion.crearHojaAutomatizada(1, ayer, 1, 'admin@boleteria-demo.com')

  const celda = hoja.celdas[0]
  const busId = operacion.buses.find((bus) => bus.cooperativaId === 1 && bus.estado === 'Activo')!.id
  celda.busId = busId
  celda.fecha = ayer
  celda.iniciada = iniciada
  operacion.cambiarEstadoHoja(hoja.id, 'Guardada')

  const viaje = new Ruta(celda.frecuenciaId, busId, ayer, EstadoRuta.PROGRAMADA)
  viaje.id = 90
  viaje.choferId = ID_CHOFER
  mocks.rutas.value = [viaje]

  const wrapper = mount(HistorialViajes, { global: { stubs: stubs() } })
  await flushPromises()
  return { wrapper, operacion, celda, frecuencia: operacion.frecuencias.find((f) => f.id === celda.frecuenciaId)! }
}

describe('HistorialViajes · lectura de viajes del chofer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    mocks.rutas.value = []
  })

  it('muestra el viaje asignado con su ruta, unidad y estado', async () => {
    const { wrapper, frecuencia } = await montar(true)

    expect(wrapper.text()).toContain('Historial de Viajes')
    expect(wrapper.text()).toContain(`${frecuencia.cantonOrigen} → ${frecuencia.cantonDestino}`)
    expect(wrapper.text()).toContain('Hoja #1')
    expect(wrapper.text()).toContain('Ruta iniciada')
    expect(mocks.feedback.showError).not.toHaveBeenCalled()
  })

  it('permite filtrar los viajes sin iniciar', async () => {
    const { wrapper } = await montar(false)

    await wrapper.find('#historial-estado').setValue('Iniciados')
    expect(wrapper.text()).toContain('No hay viajes en este rango')

    await wrapper.find('#historial-estado').setValue('Pendientes')
    expect(wrapper.text()).toContain('Sin iniciar')
  })
})
