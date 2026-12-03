// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ComprobanteBoletoModal from './ComprobanteBoletoModal.vue'
import { REINICIO_COMPRA } from '../Composables/reinicioCompra'

vi.mock('qrcode', () => ({
  default: { toCanvas: vi.fn().mockResolvedValue(undefined) },
}))
vi.mock('jsbarcode', () => ({ default: vi.fn() }))

function stubs() {
  return {
    ModalBase: {
      props: ['modelValue', 'title', 'maxWidth'],
      emits: ['update:modelValue'],
      template: '<div><slot name="header-actions" /><slot /></div>',
    },
    ButtonBase: {
      props: ['size', 'variant', 'disabled', 'loading'],
      template: '<button><slot /></button>',
    },
  }
}

function botonComprarOtro(wrapper: Awaited<ReturnType<typeof montar>>) {
  const boton = wrapper.findAll('button').find((item) => item.text().includes('Comprar otro'))
  expect(boton, 'debe existir el botón Comprar otro').toBeDefined()
  return boton!
}

async function montar(opciones: { permitirComprarOtro?: boolean; reiniciar?: () => void } = {}) {
  const wrapper = mount(ComprobanteBoletoModal, {
    props: {
      modelValue: true,
      permitirComprarOtro: opciones.permitirComprarOtro ?? false,
      contexto: { origen: 'Quito', destino: 'Guayaquil', total: 25 },
      boletos: [],
    },
    global: {
      stubs: stubs(),
      provide: opciones.reiniciar ? { [REINICIO_COMPRA as symbol]: opciones.reiniciar } : {},
    },
  })
  await flushPromises()
  return wrapper
}

describe('ComprobanteBoletoModal · Comprar otro', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('no muestra la acción fuera del flujo de compra online', async () => {
    const wrapper = await montar()

    expect(wrapper.findAll('button').some((item) => item.text().includes('Comprar otro'))).toBe(false)
  })

  it('cierra el comprobante y emite comprarOtro cuando el contenedor lo habilita', async () => {
    const wrapper = await montar({ permitirComprarOtro: true })

    await botonComprarOtro(wrapper).trigger('click')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(wrapper.emitted('comprarOtro')).toHaveLength(1)
  })

  it('ejecuta la acción de reinicio provista por ComprarBoleto', async () => {
    const reiniciar = vi.fn()
    const wrapper = await montar({ reiniciar })

    await botonComprarOtro(wrapper).trigger('click')
    await flushPromises()

    expect(reiniciar).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('comprarOtro')).toHaveLength(1)
  })
})
