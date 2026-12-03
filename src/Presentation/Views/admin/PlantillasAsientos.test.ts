// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PlantillasAsientos from './PlantillasAsientos.vue'
import { generarCeldasBase } from '../../Store/operacionStore'

const mocks = vi.hoisted(() => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
  plantillas: [] as any[],
  buses: [] as any[],
  tiposAsiento: [] as any[],
  actualizarPlantilla: vi.fn(),
  cargarPlantillas: vi.fn(async () => mocks.plantillas),
  crearPlantillaRemota: vi.fn(async (datos: any) => ({
    ...datos,
    id: 99,
    createdAt: '2026-01-01T00:00:00.000Z',
  })),
  actualizarPlantillaRemota: vi.fn(async (id: number, cambios: any) => ({
    ...cambios,
    id,
    cooperativaId: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
  })),
  eliminarPlantillaRemota: vi.fn(async () => undefined),
}))

vi.mock('../../Composables/useFeedback', () => ({
  useFeedback: () => ({ showSuccess: mocks.showSuccess, showError: mocks.showError }),
}))

vi.mock('../../Composables/usePlantillasAsientos', () => ({
  usePlantillasAsientos: () => ({
    plantillas: { value: [] },
    loading: { value: false },
    error: { value: null },
    cargarPlantillas: mocks.cargarPlantillas,
    crearPlantilla: mocks.crearPlantillaRemota,
    actualizarPlantilla: mocks.actualizarPlantillaRemota,
    eliminarPlantilla: mocks.eliminarPlantillaRemota,
  }),
}))

vi.mock('../../Composables/useCooperativaActual', () => ({
  useCooperativaActual: () => ({
    cooperativaId: { value: 1 },
    operacion: {
      get plantillas() {
        return mocks.plantillas
      },
      get buses() {
        return mocks.buses
      },
      get tiposAsiento() {
        return mocks.tiposAsiento
      },
      totalAsientosPlantilla: (plantilla: any) =>
        plantilla.celdas.filter((celda: any) =>
          celda.tipo === 'Asiento' || celda.tipo === 'Grada',
        ).length,
      actualizarPlantilla: mocks.actualizarPlantilla,
      crearPlantilla: vi.fn(),
      eliminarPlantilla: vi.fn(),
    },
  }),
}))

vi.mock('../../Components/ModalBase.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: { modelValue: Boolean, title: String, maxWidth: String },
      setup(props, { slots }) {
        return () =>
          props.modelValue
            ? h('div', { 'data-test': 'modal' }, [slots.default?.(), slots.footer?.()])
            : null
      },
    }),
  }
})

vi.mock('../../Components/InputBase.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      props: {
        modelValue: [String, Number],
        id: String,
        label: String,
        type: String,
        error: String,
        placeholder: String,
        required: Boolean,
      },
      emits: ['update:modelValue'],
      setup(props, { emit }) {
        return () =>
          h('input', {
            id: props.id,
            type: props.type ?? 'text',
            value: props.modelValue,
            onInput: (event: Event) =>
              emit('update:modelValue', (event.target as HTMLInputElement).value),
          })
      },
    }),
  }
})

function celda(fila: number, columna: number) {
  return (mocks.plantillas[0].celdas as any[]).find(
    (c) => c.fila === fila && c.columna === columna,
  )
}

describe('PlantillasAsientos', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.plantillas = [
      {
        id: 1,
        cooperativaId: 1,
        nombre: 'Plantilla de prueba',
        filas: 3,
        columnas: 4,
        pisos: 1,
        celdas: generarCeldasBase(3, 4, 1),
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]
    mocks.buses = []
    mocks.tiposAsiento = [
      {
        id: 1,
        nombre: 'Normal',
        colorHex: '#3498db',
        recargoPorcentaje: 0,
        descripcion: '',
        bloqueado: true,
        estado: true,
      },
    ]
  })

  async function abrirEditor() {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(PlantillasAsientos, { global: { plugins: [pinia] } })
    const botones = wrapper.findAll('button')
    const editar = botones.find((b) => b.text() === 'Editar distribución')
    expect(editar).toBeDefined()
    await editar!.trigger('click')
    await flushPromises()
    return wrapper
  }

  it('genera pasillo central y zona de puerta en la plantilla base', () => {
    expect(celda(1, 2)?.tipo).toBe('Pasillo')
    expect(celda(2, 2)?.tipo).toBe('Pasillo')
    expect(celda(2, 1)?.tipo).toBe('Puerta')
    expect(celda(2, 4)?.tipo).toBe('Puerta')
  })

  it('genera variantes base sin baño y con puerta al medio', () => {
    const sinBano = generarCeldasBase(3, 4, 1, { bano: false, puertaAlMedio: false })
    expect(sinBano.some((c) => c.tipo === 'Bano')).toBe(false)
    expect(sinBano.some((c) => c.tipo === 'Puerta')).toBe(false)

    const conPuerta = generarCeldasBase(3, 4, 1, { bano: false, puertaAlMedio: true })
    expect(conPuerta.some((c) => c.tipo === 'Bano')).toBe(false)
    expect(conPuerta.some((c) => c.fila === 2 && c.columna === 1 && c.tipo === 'Puerta')).toBe(true)
  })

  it('permite quitar un asiento y renumerar los restantes', async () => {
    const wrapper = await abrirEditor()

    await wrapper.find('[data-test="quitar-1-1"]').trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'Guardar plantilla')!.trigger('click')
    await flushPromises()

    const celdasGuardadas = mocks.actualizarPlantilla.mock.calls[0][1].celdas as any[]
    expect(celdasGuardadas.find((c) => c.fila === 1 && c.columna === 1)?.tipo).toBe('Vacio')
    const numeros = celdasGuardadas
      .filter((c) => c.tipo === 'Asiento')
      .map((c) => c.numero)
      .sort((a, b) => a - b)
    expect(numeros).toEqual([1, 2])
  })

  it('renumera todos los asientos con el botón del editor', async () => {
    const wrapper = await abrirEditor()

    await wrapper.findAll('button').find((b) => b.text().includes('Grada'))!.trigger('click')
    await wrapper.find('[data-test="celda-2-3"]').trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'Renumerar todos los asientos')!.trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'Guardar plantilla')!.trigger('click')
    await flushPromises()

    const celdasGuardadas = mocks.actualizarPlantilla.mock.calls[0][1].celdas as any[]
    const asientos = celdasGuardadas.filter((c) => c.tipo === 'Asiento' || c.tipo === 'Grada')
    expect(asientos.map((c) => c.numero).sort()).toEqual([1, 2, 3])
    expect(asientos.every((c) => !c.numeroManual)).toBe(true)
  })

  it('muestra pinceles, instrucciones y mover a la derecha en una sola vista', async () => {
    const wrapper = await abrirEditor()

    expect(wrapper.text()).toContain('Pinceles')
    expect(wrapper.text()).toContain('Instrucciones')
    expect(wrapper.find('[title="Mover a la derecha"]').exists()).toBe(true)
    expect(wrapper.findAll('button').some((b) => b.text() === 'Renumerar todos los asientos')).toBe(true)
    expect(wrapper.find('#numero-asiento').exists()).toBe(false)
  })

  it('pinta gradas con el pincel y las conserva como asientos vendibles', async () => {
    const wrapper = await abrirEditor()
    const pincelGrada = wrapper.findAll('button').find((b) => b.text().includes('Grada'))
    expect(pincelGrada).toBeDefined()

    await pincelGrada!.trigger('click')
    await wrapper.find('[data-test="celda-2-3"]').trigger('click')
    expect(wrapper.find('[data-test="celda-2-3"]').attributes('title')).toContain('Grada')
    expect(wrapper.text()).toContain('Grada')

    await wrapper.findAll('button').find((b) => b.text() === 'Guardar plantilla')!.trigger('click')
    await flushPromises()

    const celdasGuardadas = mocks.actualizarPlantilla.mock.calls[0][1].celdas as any[]
    expect(celdasGuardadas.find((c) => c.fila === 2 && c.columna === 3)).toMatchObject({
      tipo: 'Grada',
      tipoAsiento: 'Normal',
    })
    expect(celdasGuardadas.find((c) => c.fila === 2 && c.columna === 3)?.numero).toBeGreaterThan(0)
    expect(celdasGuardadas.filter((c) => c.tipo === 'Asiento' || c.tipo === 'Grada'))
      .toHaveLength(celdasGuardadas.filter((c) => c.tipo === 'Asiento').length + 1)
  })

  it('permite pintar una grada, quitarla y renumerar el resto', async () => {
    const wrapper = await abrirEditor()
    await wrapper.findAll('button').find((b) => b.text().includes('Grada'))!.trigger('click')
    await wrapper.find('[data-test="celda-2-3"]').trigger('click')

    expect(wrapper.find('[data-test="celda-2-3"]').attributes('title')).toContain('Grada')

    await wrapper.find('[data-test="quitar-2-3"]').trigger('click')
    expect(wrapper.find('[data-test="celda-2-3"]').attributes('title')).toContain('Vacío')

    await wrapper.findAll('button').find((b) => b.text() === 'Guardar plantilla')!.trigger('click')
    await flushPromises()
    const celdasGuardadas = mocks.actualizarPlantilla.mock.calls[0][1].celdas as any[]
    expect(celdasGuardadas.find((c) => c.fila === 2 && c.columna === 3)?.tipo).toBe('Vacio')
    expect(celdasGuardadas.find((c) => c.fila === 2 && c.columna === 3)?.numero).toBeUndefined()
    expect(celdasGuardadas.filter((c) => c.tipo === 'Asiento').map((c) => c.numero).sort()).toEqual([1, 2])
  })

  it('mueve la zona de puerta con los controles del editor', async () => {
    const wrapper = await abrirEditor()

    await wrapper.find('[title="Mover a la derecha"]').trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'Guardar plantilla')!.trigger('click')
    await flushPromises()

    const celdasGuardadas = mocks.actualizarPlantilla.mock.calls[0][1].celdas as any[]
    expect(celdasGuardadas.find((c) => c.fila === 2 && c.columna === 1)?.tipo).toBe('Vacio')
    expect(celdasGuardadas.find((c) => c.fila === 2 && c.columna === 2)?.tipo).toBe('Puerta')
  })
})
