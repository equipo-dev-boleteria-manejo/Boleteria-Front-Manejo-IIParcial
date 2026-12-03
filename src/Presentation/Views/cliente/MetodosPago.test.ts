// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MetodosPago from './MetodosPago.vue'
import { useAuthStore } from '../../Store/authStore'
import { useMetodosPagoStore } from '../../Store/metodosPagoStore'
import { useNotificacionesStore } from '../../Store/notificacionesStore'
import { useUiStore } from '../../Store/uiStore'
import { RolUsuario } from '../../../Domain/Constants/EstadosSistema'

describe('MetodosPago', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.user = {
      id: 'usr-cliente',
      email: 'cliente.demo@boleteria-demo.com',
      rol: RolUsuario.CLIENTE,
    }
  })

  it('lista las tarjetas demo y agrega una nueva válida', async () => {
    const wrapper = mount(MetodosPago)
    await flushPromises()
    const metodos = useMetodosPagoStore()
    const notificaciones = useNotificacionesStore()

    expect(metodos.total).toBe(2)
    await wrapper.find('#alias').setValue('Visa viajes')
    await wrapper.find('#ultimos4').setValue('1234')
    await wrapper.find('#vencimiento').setValue('10/29')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(metodos.total).toBe(3)
    expect(metodos.items.some((item) => item.ultimos4 === '1234')).toBe(true)
    expect(notificaciones.items[0].titulo).toBe('Método de pago agregado')
  })

  it('muestra un error si los últimos dígitos no son válidos', async () => {
    const wrapper = mount(MetodosPago)
    await flushPromises()
    const metodos = useMetodosPagoStore()

    await wrapper.find('#alias').setValue('Tarjeta')
    await wrapper.find('#ultimos4').setValue('12')
    await wrapper.find('#vencimiento').setValue('10/29')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const ui = useUiStore()
    expect(metodos.total).toBe(2)
    expect(ui.toasts.some((toast) => toast.message.includes('Los últimos 4 dígitos'))).toBe(true)
  })
})
