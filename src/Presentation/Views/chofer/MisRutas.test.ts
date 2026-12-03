// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick, ref } from 'vue'
import MisRutas from './MisRutas.vue'
import { useAuthStore } from '../../Store/authStore'
import { useOperacionStore } from '../../Store/operacionStore'
import { Ruta } from '../../../Domain/Entities/Ruta'
import { EstadoRuta, RolUsuario } from '../../../Domain/Constants/EstadosSistema'

const ID_CHOFER = 'chofer-1'
const ID_OTRO = 'chofer-2'

const mocks = vi.hoisted(() => ({
  rutas: { value: [] as Ruta[] },
  feedback: { showSuccess: vi.fn(), showError: vi.fn() },
  push: vi.fn(),
  configuracion: { supabaseConfigurado: false },
  remoto: {
    sincronizarHojasRuta: vi.fn().mockResolvedValue(true),
    actualizarCeldaRemota: vi.fn().mockResolvedValue(true),
    error: { value: '' },
  },
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('../../Composables/useFeedback', () => ({ useFeedback: () => mocks.feedback }))
vi.mock('../../Composables/useOperacionRemota', () => ({ useOperacionRemota: () => mocks.remoto }))
vi.mock('../../Utils/configuracion', () => ({
  get supabaseConfigurado() {
    return mocks.configuracion.supabaseConfigurado
  },
}))
vi.mock('../../Composables/usePasajerosTurno', () => ({
  usePasajerosTurno: () => ({
    rutas: mocks.rutas,
    cargando: { value: false },
    error: { value: null },
    cargarPasajeros: vi.fn().mockResolvedValue(undefined),
    pasajerosDe: vi.fn(() => []),
  }),
}))

function stubs() {
  return {
    CardBase: {
      props: ['title', 'subtitle'],
      template: '<div><slot /></div>',
    },
    InputBase: {
      props: ['modelValue', 'id', 'label', 'type'],
      template: '<input :id="id" :value="modelValue" />',
    },
    ButtonBase: {
      props: ['disabled', 'variant', 'size'],
      template: '<button :disabled="disabled"><slot /></button>',
    },
  }
}

async function montar() {
  const wrapper = mount(MisRutas, { global: { stubs: stubs() } })
  await nextTick()
  await flushPromises()
  await nextTick()
  return wrapper
}

function botonIniciar(wrapper: Awaited<ReturnType<typeof montar>>) {
  return wrapper.findAll('button').find((item) => item.text().includes('Iniciar ruta/frecuencia'))
}

describe('MisRutas · guardas para iniciar una frecuencia', () => {
  let operacion: ReturnType<typeof useOperacionStore>
  let hoy: string
  let frecuenciaId: number
  let busId: number
  let hojaId: number

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    mocks.configuracion.supabaseConfigurado = false
    mocks.remoto.sincronizarHojasRuta.mockResolvedValue(true)
    mocks.remoto.actualizarCeldaRemota.mockResolvedValue(true)
    mocks.remoto.error.value = ''
    setActivePinia(createPinia())

    const auth = useAuthStore()
    auth.user = {
      id: ID_CHOFER,
      email: 'chofer.demo@boleteria-demo.com',
      rol: RolUsuario.CHOFER,
      cooperativaId: 1,
      nombre: 'Carlos Chofer',
    }

    operacion = useOperacionStore()
    hoy = operacion.hoyISO()
    const hoja = operacion.crearHojaAutomatizada(1, hoy, 1, 'admin@example.com')
    hojaId = hoja.id
    operacion.cambiarEstadoHoja(hojaId, 'Guardada')

    const primerBus = operacion.buses.find((bus) => bus.cooperativaId === 1 && bus.estado === 'Activo')!
    const celda = operacion.celdasDeBus(primerBus.id, hoy)[0]
    frecuenciaId = celda.celda.frecuenciaId
    busId = celda.celda.busId!

    const ruta = new Ruta(frecuenciaId, busId, hoy, EstadoRuta.PROGRAMADA)
    ruta.id = 50
    ruta.choferId = ID_CHOFER
    mocks.rutas.value = [ruta]
  })

  it('muestra el botón Iniciar y marca la celda cuando la frecuencia es del chofer', async () => {
    const wrapper = await montar()

    expect(botonIniciar(wrapper)).toBeDefined()
    await botonIniciar(wrapper)!.trigger('click')
    await flushPromises()

    const celda = operacion.hojas[0].celdas.find(
      (item) => item.frecuenciaId === frecuenciaId && item.fecha === hoy,
    )
    expect(celda?.iniciada).toBe(true)
    expect(mocks.feedback.showSuccess).toHaveBeenCalled()
  })

  it('oculta Iniciar cuando la ruta está asignada a otro chofer', async () => {
    mocks.rutas.value[0].choferId = ID_OTRO
    const wrapper = await montar()

    expect(botonIniciar(wrapper)).toBeUndefined()
    expect(wrapper.text()).toContain('Sin permiso para iniciar')
  })

  it('impide iniciar aunque se invoque la acción directamente sin permiso', async () => {
    mocks.rutas.value[0].choferId = ID_OTRO
    const auth = useAuthStore()
    if (auth.user) auth.user.rol = RolUsuario.OFICINISTA
    const wrapper = await montar()

    const turno = {
      hoja: operacion.hojas[0],
      celda: operacion.hojas[0].celdas[0],
    }
    await (wrapper.vm as unknown as { iniciar: (turno: unknown) => void }).iniciar(turno)

    expect(mocks.feedback.showError).toHaveBeenCalledWith('Solo el chofer asignado puede iniciar la ruta.')
    expect(operacion.hojas[0].celdas[0].iniciada).toBe(false)
  })

  it('limita el selector a la unidad asignada al chofer', async () => {
    const wrapper = await montar()
    const selector = wrapper.find('#chofer-bus')

    expect(selector.attributes('disabled')).toBeDefined()
    expect(selector.findAll('option')).toHaveLength(1)
    expect(Number((selector.element as HTMLSelectElement).value)).toBe(busId)
    expect(wrapper.text()).toContain('No puedes seleccionar otra unidad')
  })

  it('registra el inicio de la frecuencia en Supabase cuando está configurado', async () => {
    mocks.configuracion.supabaseConfigurado = true
    const wrapper = await montar()

    await botonIniciar(wrapper)!.trigger('click')
    await flushPromises()
    await nextTick()

    expect(mocks.remoto.sincronizarHojasRuta).toHaveBeenCalledWith(1)
    expect(mocks.remoto.actualizarCeldaRemota).toHaveBeenCalledWith(hojaId, frecuenciaId, hoy, {
      iniciada: true,
    })
    expect(mocks.feedback.showSuccess).toHaveBeenCalled()
  })

  it('avisa si Supabase no pudo registrar el inicio de la frecuencia', async () => {
    mocks.configuracion.supabaseConfigurado = true
    mocks.remoto.actualizarCeldaRemota.mockResolvedValueOnce(false)
    mocks.remoto.error.value = 'No se pudo actualizar la celda en Supabase.'
    const wrapper = await montar()

    await botonIniciar(wrapper)!.trigger('click')
    await flushPromises()
    await nextTick()

    expect(mocks.feedback.showError).toHaveBeenCalledWith('No se pudo actualizar la celda en Supabase.')
  })
})
