// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Notificaciones from './Notificaciones.vue'
import { useAuthStore } from '../../Store/authStore'
import { useNotificacionesStore } from '../../Store/notificacionesStore'
import { useUiStore } from '../../Store/uiStore'
import { RolUsuario } from '../../../Domain/Constants/EstadosSistema'

describe('Notificaciones', () => {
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

  it('muestra los avisos y permite marcarlos todos como leídos', async () => {
    const wrapper = mount(Notificaciones, {
      global: { stubs: { 'router-link': { template: '<a><slot /></a>' } } },
    })
    await flushPromises()
    const notificaciones = useNotificacionesStore()

    expect(wrapper.text()).toContain('¡Bienvenido/a a tu panel!')
    expect(notificaciones.totalNoLeidas).toBe(3)

    const boton = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Marcar todas como leídas'))
    await boton!.trigger('click')
    await flushPromises()

    const ui = useUiStore()
    expect(notificaciones.totalNoLeidas).toBe(0)
    expect(ui.toasts.some((toast) => toast.message.includes('Todas las notificaciones'))).toBe(true)
  })

  it('filtra las no leídas y muestra un estado vacío', async () => {
    const wrapper = mount(Notificaciones, {
      global: { stubs: { 'router-link': { template: '<a><slot /></a>' } } },
    })
    await flushPromises()
    const notificaciones = useNotificacionesStore()
    notificaciones.marcarTodas()
    await wrapper.findAll('button').find((b) => b.text().includes('No leídas'))!.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Ya revisaste todos tus avisos.')
  })

  it('ofrece Comprar boleto en el estado vacío solo al cliente', async () => {
    const auth = useAuthStore()
    const montar = async () => {
      const wrapper = mount(Notificaciones, {
        global: { stubs: { 'router-link': { template: '<a><slot /></a>' } } },
      })
      await flushPromises()
      useNotificacionesStore().limpiar()
      await flushPromises()
      return wrapper
    }

    auth.user = { ...auth.user!, rol: RolUsuario.CLIENTE }
    const cliente = await montar()
    expect(cliente.text()).toContain('No hay notificaciones aquí')
    expect(cliente.text()).toContain('Comprar boleto')

    auth.user = { ...auth.user!, rol: RolUsuario.ADMIN }
    const admin = await montar()
    expect(admin.text()).toContain('No hay notificaciones aquí')
    expect(admin.text()).not.toContain('Comprar boleto')
  })
})
