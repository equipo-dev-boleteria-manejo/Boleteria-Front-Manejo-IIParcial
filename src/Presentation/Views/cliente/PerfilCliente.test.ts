// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PerfilCliente from './PerfilCliente.vue'
import { useAuthStore } from '../../Store/authStore'
import { useNotificacionesStore } from '../../Store/notificacionesStore'
import { useUiStore } from '../../Store/uiStore'
import { RolUsuario } from '../../../Domain/Constants/EstadosSistema'
import { SUPER_ADMIN_CONFIG } from '../../../Domain/Constants/SuperAdmin'

function montar() {
  return mount(PerfilCliente, {
    global: {
      stubs: { 'router-link': { template: '<a><slot /></a>' } },
    },
  })
}

describe('PerfilCliente', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.user = {
      id: 'usr-cliente',
      email: 'cliente.demo@boleteria-demo.com',
      rol: RolUsuario.CLIENTE,
      nombres: 'Ana',
      apellidos: 'Torres',
      cedula: '0102030405',
    }
  })

  it('guarda el teléfono normalizado y genera una notificación', async () => {
    const wrapper = montar()
    const auth = useAuthStore()
    const notificaciones = useNotificacionesStore()
    notificaciones.cargar(auth.user)

    await wrapper.find('#telefono').setValue('+593 991234567')
    const botonGuardar = wrapper.findAll('button').find((b) => b.text().includes('Guardar cambios'))
    await botonGuardar!.trigger('click')
    await flushPromises()

    expect(auth.user?.telefono).toBe('0991234567')
    expect(notificaciones.total).toBe(4)
    expect(notificaciones.items[0].titulo).toBe('Perfil actualizado')
  })

  it('rechaza un teléfono inválido sin modificar el perfil', async () => {
    const wrapper = montar()
    const auth = useAuthStore()

    await wrapper.find('#telefono').setValue('123')
    const botonGuardar = wrapper.findAll('button').find((b) => b.text().includes('Guardar cambios'))
    await botonGuardar!.trigger('click')
    await flushPromises()

    const ui = useUiStore()
    expect(auth.user?.telefono).toBeUndefined()
    expect(ui.toasts.some((toast) => toast.message.includes('Ingresa un teléfono válido'))).toBe(true)
  })

  it('acepta una foto de perfil válida como vista previa', async () => {
    const wrapper = montar()
    const input = wrapper.find('input[type="file"]')
    const archivo = new File(['contenido'], 'foto.png', { type: 'image/png' })
    Object.defineProperty(input.element, 'files', { value: [archivo], configurable: true })

    await input.trigger('change')
    await vi.waitFor(() => {
      expect(wrapper.find('img[alt="Foto de perfil"]').exists()).toBe(true)
    })
    await flushPromises()

    const imagen = wrapper.find('img[alt="Foto de perfil"]')
    expect(imagen.attributes('src')).toContain('data:image/png')
  })

  it('muestra Ver mis reservas solo para el cliente', () => {
    const auth = useAuthStore()
    expect(montar().text()).toContain('Ver mis reservas →')

    auth.user = { ...auth.user!, rol: RolUsuario.ADMIN }
    expect(montar().text()).not.toContain('Ver mis reservas →')
  })

  it.each([
    {
      caso: 'superadmin por correo',
      email: SUPER_ADMIN_CONFIG.EMAIL_PRIMARY,
      rol: RolUsuario.ADMIN,
      etiqueta: 'Superadministrador',
    },
    {
      caso: 'encargado',
      email: 'encargado.demo@boleteria-demo.com',
      rol: RolUsuario.ENCARGADO,
      etiqueta: 'Encargado',
    },
    {
      caso: 'ayudante',
      email: 'ayudante.demo@boleteria-demo.com',
      rol: RolUsuario.AYUDANTE,
      etiqueta: 'Ayudante',
    },
  ])('muestra la etiqueta $etiqueta para $caso', ({ email, rol, etiqueta }) => {
    const auth = useAuthStore()
    auth.user = { ...auth.user!, email, rol }

    expect(montar().text()).toContain(etiqueta)
  })
})
