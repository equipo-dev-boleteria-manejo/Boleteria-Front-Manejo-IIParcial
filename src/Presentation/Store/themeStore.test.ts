// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useAuthStore } from './authStore'
import { useOperacionStore } from './operacionStore'
import {
  COLOR_TEMA_GENERICO_PRIMARIO,
  COLOR_TEMA_GENERICO_SECUNDARIO,
  esRolCooperativa,
  useThemeStore,
} from './themeStore'
import { RolUsuario } from '../../Domain/Constants/EstadosSistema'

describe('themeStore', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('reconoce los roles de cooperativa, incluidos encargado y ayudante', () => {
    expect(esRolCooperativa(RolUsuario.ADMIN)).toBe(true)
    expect(esRolCooperativa(RolUsuario.ENCARGADO)).toBe(true)
    expect(esRolCooperativa(RolUsuario.OFICINISTA)).toBe(true)
    expect(esRolCooperativa(RolUsuario.AYUDANTE)).toBe(true)
    expect(esRolCooperativa(RolUsuario.CHOFER)).toBe(true)
    expect(esRolCooperativa(RolUsuario.CLIENTE)).toBe(false)
    expect(esRolCooperativa(null)).toBe(false)
  })

  it('guarda redes y soporte en el perfil persistido de la cooperativa', async () => {
    const authStore = useAuthStore()
    authStore.user = { id: 'adm-1', email: 'admin@cooperativa.ec', rol: RolUsuario.ADMIN }
    const operacion = useOperacionStore()
    const theme = useThemeStore()
    const cooperativa = operacion.cooperativaPorDefecto!
    theme.activarCooperativa(cooperativa.id)
    theme.guardarDatosContacto(cooperativa.id, {
      redes: { facebook: 'https://fb.me/coop', x: 'https://x.com/coop' },
      soporte: { email: 'soporte@coop.ec', telefono: '1800-123' },
    })

    expect(theme.redes).toMatchObject({
      facebook: 'https://fb.me/coop',
      x: 'https://x.com/coop',
      instagram: '',
      web: '',
    })
    expect(theme.soporte).toEqual({ email: 'soporte@coop.ec', telefono: '1800-123' })
    expect(operacion.obtenerCooperativa(cooperativa.id)).toMatchObject({
      redes: { facebook: 'https://fb.me/coop', x: 'https://x.com/coop' },
      soporte: { email: 'soporte@coop.ec', telefono: '1800-123' },
    })

    await nextTick()
    const guardado = JSON.parse(localStorage.getItem('boleteria_operacion_v1') ?? '{}')
    const perfilGuardado = guardado.cooperativas.find((c: { id: number }) => c.id === cooperativa.id)
    expect(perfilGuardado.redes).toMatchObject({
      facebook: 'https://fb.me/coop',
      x: 'https://x.com/coop',
    })
    expect(perfilGuardado.soporte).toEqual({ email: 'soporte@coop.ec', telefono: '1800-123' })
  })

  it('recupera redes y soporte del perfil persistido al crear una nueva sesión', async () => {
    const authStore = useAuthStore()
    authStore.user = { id: 'adm-1', email: 'admin@cooperativa.ec', rol: RolUsuario.ADMIN }
    const operacion = useOperacionStore()
    const cooperativa = operacion.cooperativaPorDefecto!
    operacion.actualizarCooperativa(cooperativa.id, {
      redes: { facebook: 'https://fb.me/persistida', instagram: '', x: '', web: '' },
      soporte: { email: 'ayuda@persistida.ec', telefono: '1800-999' },
    })
    await nextTick()

    setActivePinia(createPinia())
    const themeNuevo = useThemeStore()
    themeNuevo.activarCooperativa(cooperativa.id)

    expect(themeNuevo.redes.facebook).toBe('https://fb.me/persistida')
    expect(themeNuevo.soporte).toEqual({ email: 'ayuda@persistida.ec', telefono: '1800-999' })
  })

  it('aplica el tema de la cooperativa solo a roles de cooperativa', () => {
    const authStore = useAuthStore()
    const operacion = useOperacionStore()
    const theme = useThemeStore()
    const cooperativa = operacion.cooperativaPorDefecto
    expect(cooperativa).not.toBeNull()

    authStore.user = { id: 'ofi-1', email: 'ofi@cooperativa.ec', rol: RolUsuario.ENCARGADO }
    theme.activarCooperativa(cooperativa!.id)
    theme.aplicarTema()
    expect(theme.usaIdentidadCooperativa).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--color-primario')).toBe(
      theme.colorPrimario,
    )

    authStore.user = { id: 'cli-1', email: 'cliente@correo.ec', rol: RolUsuario.CLIENTE }
    theme.aplicarTema()
    expect(theme.usaIdentidadCooperativa).toBe(false)
    expect(document.documentElement.style.getPropertyValue('--color-primario')).toBe(
      COLOR_TEMA_GENERICO_PRIMARIO,
    )
    expect(document.documentElement.style.getPropertyValue('--color-secundario')).toBe(
      COLOR_TEMA_GENERICO_SECUNDARIO,
    )
  })

  it('el superadmin conserva el tema genérico aunque su rol sea admin', () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'super',
      email: 'admin.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
    }
    const theme = useThemeStore()
    expect(theme.usaIdentidadCooperativa).toBe(false)
    theme.aplicarTema()
    expect(document.documentElement.style.getPropertyValue('--color-primario')).toBe(
      COLOR_TEMA_GENERICO_PRIMARIO,
    )
  })

  it('deriva los tonos claros/oscuros y reacciona al editar los colores del perfil', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'adm-1',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
      cooperativaId: 1,
    }
    const theme = useThemeStore()
    const operacion = useOperacionStore()
    theme.activarCooperativa(1)
    operacion.actualizarCooperativa(1, {
      colorPrimario: '#ff0000',
      colorSecundario: '#00ff00',
    })
    await nextTick()

    const root = document.documentElement.style
    expect(root.getPropertyValue('--color-primario')).toBe('#ff0000')
    expect(root.getPropertyValue('--color-secundario')).toBe('#00ff00')
    expect(root.getPropertyValue('--color-primario-claro')).toBe('#ffb8b8')
    expect(root.getPropertyValue('--color-primario-oscuro')).toBe('#c70000')
    expect(root.getPropertyValue('--color-primario-suave')).toBe('#ff00001a')
  })
})
