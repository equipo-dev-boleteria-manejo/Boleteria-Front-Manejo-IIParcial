// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ComprarBoleto from './ComprarBoleto.vue'
import BuscarRutas from './BuscarRutas.vue'

describe('ComprarBoleto', () => {
  it('muestra una vista propia del cliente y reutiliza el flujo sin encabezado público', () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = shallowMount(ComprarBoleto, { global: { plugins: [pinia] } })
    const texto = wrapper.text()

    expect(texto).toContain('Comprar boleto')
    expect(texto).toContain('Compra online · mi cuenta')
    expect(texto).toContain('1. Buscar')
    expect(texto).not.toContain('Búsqueda pública · sin registro')

    const flujo = wrapper.findComponent(BuscarRutas)
    expect(flujo.exists()).toBe(true)
    expect(flujo.props('ocultarCabecera')).toBe(true)
  })
})
