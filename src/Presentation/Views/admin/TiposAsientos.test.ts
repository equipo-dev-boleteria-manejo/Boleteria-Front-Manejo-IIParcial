// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TiposAsientos from './TiposAsientos.vue'

const supabaseMock = vi.hoisted(() => ({ from: vi.fn() }))
const estadoRemoto = vi.hoisted(() => ({ filas: [] as Record<string, unknown>[] }))
const feedbackMock = vi.hoisted(() => ({
  confirm: vi.fn(async () => true),
  showSuccess: vi.fn(),
  showError: vi.fn(),
}))

vi.mock('../../../Infrastructure/Api/supabaseClient', () => ({
  supabase: supabaseMock,
}))

vi.mock('../../Composables/useFeedback', () => ({
  useFeedback: () => feedbackMock,
}))

vi.mock('../../Utils/configuracion', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../Utils/configuracion')>()
  return { ...original, supabaseConfigurado: true }
})

/** Query builder encadenable: cubre select/ilike/insert/update/eq/single de ISeatTypeRepository. */
function consultaCon(filas: Record<string, unknown>[]) {
  const consulta: Record<string, any> = {}
  let insertado: Record<string, unknown> | null = null
  let actualizado: Record<string, unknown> | null = null

  const filaUnica = () => {
    const base = filas[0] ?? insertado ?? { Id: 1 }
    return { data: actualizado ? { ...base, ...actualizado } : base, error: null }
  }

  Object.assign(consulta, {
    select: vi.fn(() => consulta),
    order: vi.fn(() => consulta),
    ilike: vi.fn(() => consulta),
    eq: vi.fn(() => consulta),
    maybeSingle: vi.fn(async () => filaUnica()),
    single: vi.fn(async () => filaUnica()),
    insert: vi.fn((registros: Record<string, unknown>[]) => {
      insertado = Array.isArray(registros) ? registros[0] ?? null : null
      return consulta
    }),
    update: vi.fn((cambios: Record<string, unknown>) => {
      actualizado = cambios
      return consulta
    }),
    delete: vi.fn(() => consulta),
    then: (
      resolve: (valor: unknown) => unknown,
      reject?: (error: unknown) => unknown,
    ) => Promise.resolve({ data: filas, error: null }).then(resolve, reject),
  })
  return consulta
}

describe('TiposAsientos (CRUD de SeatTypes mediante useSeatTypes)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    feedbackMock.confirm.mockResolvedValue(true)
    estadoRemoto.filas = []
    supabaseMock.from.mockImplementation(() => consultaCon(estadoRemoto.filas))
  })

  async function montar() {
    const wrapper = mount(TiposAsientos, {
      global: {
        stubs: {
          ModalBase: {
            props: ['modelValue'],
            template: '<div v-if="modelValue"><slot /><slot name="footer" /></div>',
          },
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  function actualizaciones(): Record<string, unknown>[] {
    return supabaseMock.from.mock.results.flatMap(
      (resultado) => resultado.value?.update?.mock.calls ?? [],
    ).map((llamada: unknown[]) => llamada[0] as Record<string, unknown>)
  }

  it('mantiene Normal bloqueada en la UI', async () => {
    const wrapper = await montar()
    const recargos = wrapper.findAll('input[type="number"]')
    const bloqueados = recargos.filter((input) => input.attributes('disabled') !== undefined)

    expect(bloqueados.length).toBeGreaterThan(0)
    expect(wrapper.text()).toContain('Base')
    expect(wrapper.text()).toContain('Tarifa base fija')
  })

  it('crea el tipo en Supabase con RecargoPorcentaje y Bloqueado', async () => {
    const wrapper = await montar()

    const nuevo = wrapper.findAll('button').find((boton) => boton.text().includes('Nuevo tipo'))
    expect(nuevo).toBeDefined()
    await nuevo!.trigger('click')

    await wrapper.find('#tipo-nombre').setValue('Panorámico')
    await wrapper.find('#tipo-recargo').setValue('25')
    const botonCrear = wrapper.findAll('button').find((boton) => boton.text().includes('Crear tipo'))
    expect(botonCrear).toBeDefined()
    await botonCrear!.trigger('click')
    await flushPromises()

    const inserciones = supabaseMock.from.mock.results.flatMap(
      (resultado) => resultado.value?.insert?.mock.calls ?? [],
    )
    expect(supabaseMock.from).toHaveBeenCalledWith('SeatTypes')
    expect(inserciones.length).toBeGreaterThan(0)
    expect(inserciones[0][0][0]).toMatchObject({
      Nombre: 'Panorámico',
      RecargoPorcentaje: 25,
      Bloqueado: false,
      Estado: true,
      PrecioBase: 10,
    })
  })

  it('actualiza el recargo y desactiva el tipo al eliminarlo tras confirmar', async () => {
    estadoRemoto.filas = [{ Id: 2, Nombre: 'VIP' }]
    const wrapper = await montar()

    const recargos = wrapper
      .findAll('input[type="number"]')
      .filter((input) => input.attributes('disabled') === undefined)
    // El primero es la tarifa referencia; el segundo VIP (normal está bloqueada).
    const recargoVip = recargos[1]
    await recargoVip.setValue('40')
    await recargoVip.trigger('change')
    await flushPromises()

    expect(
      actualizaciones().some(
        (fila) => fila.RecargoPorcentaje === 40 && fila.Estado === true,
      ),
    ).toBe(true)

    const cantidadAntesDeEliminar = actualizaciones().length
    const botonEliminar = wrapper
      .findAll('button')
      .find(
        (boton) =>
          boton.text().includes('Eliminar') &&
          boton.attributes('disabled') === undefined,
      )
    expect(botonEliminar).toBeDefined()
    await botonEliminar!.trigger('click')
    await flushPromises()

    expect(feedbackMock.confirm).toHaveBeenCalled()
    expect(actualizaciones().slice(cantidadAntesDeEliminar).some((fila) => fila.Estado === false)).toBe(true)
  })

  it('no elimina el tipo si se cancela la confirmación', async () => {
    estadoRemoto.filas = [{ Id: 2, Nombre: 'VIP' }]
    feedbackMock.confirm.mockResolvedValue(false)
    const wrapper = await montar()

    const cantidadAntes = actualizaciones().length
    const botonEliminar = wrapper
      .findAll('button')
      .find(
        (boton) =>
          boton.text().includes('Eliminar') &&
          boton.attributes('disabled') === undefined,
      )
    await botonEliminar!.trigger('click')
    await flushPromises()

    expect(actualizaciones().slice(cantidadAntes).every((fila) => fila.Estado !== false)).toBe(true)
  })
})
