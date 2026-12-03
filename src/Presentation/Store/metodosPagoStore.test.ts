// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMetodosPagoStore } from './metodosPagoStore'

const USUARIO = { id: 'usr-cliente', email: 'cliente.demo@boleteria-demo.com' }

describe('metodosPagoStore', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('carga tarjetas demo y mantiene una principal', () => {
    const store = useMetodosPagoStore()
    store.cargar(USUARIO)

    expect(store.total).toBe(2)
    expect(store.principal?.ultimos4).toBe('4242')
  })

  it('agrega, cambia principal y elimina tarjetas', () => {
    const store = useMetodosPagoStore()
    store.cargar(USUARIO)
    const nueva = store.agregar({
      alias: 'Visa viajes',
      marca: 'Visa',
      ultimos4: '1234',
      vencimiento: '10/29',
    })

    expect(store.total).toBe(3)
    store.hacerPrincipal(nueva.id)
    expect(store.principal?.id).toBe(nueva.id)

    store.eliminar(nueva.id)
    expect(store.total).toBe(2)
    expect(store.principal).not.toBeNull()
  })
})
