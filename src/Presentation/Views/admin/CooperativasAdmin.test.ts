// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import CooperativasAdmin from './CooperativasAdmin.vue'

const mocks = vi.hoisted(() => ({
  registrarCooperativa: vi.fn(),
  descartarPendiente: vi.fn(),
  showSuccess: vi.fn(),
  showError: vi.fn(),
  confirm: vi.fn(),
  consultarDependenciasCooperativa: vi.fn(),
  dependenciasBloqueantes: vi.fn(),
  eliminarCooperativaRemota: vi.fn(),
  eliminarCooperativaLocal: vi.fn(),
  obtenerLimitePublicidad: vi.fn(),
  actualizarLimitePublicidad: vi.fn(),
  errorRemoto: { value: '' },
  cooperativas: [] as any[],
}))

vi.mock('../../Composables/useCooperativaActual', () => ({
  useCooperativaActual: () => ({
    esSuper: true,
    operacion: {
      cooperativas: mocks.cooperativas,
      buses: [],
      frecuencias: [],
      obtenerCooperativa: vi.fn(),
      actualizarCooperativa: vi.fn(),
      eliminarCooperativa: mocks.eliminarCooperativaLocal,
    },
  }),
}))

vi.mock('../../Composables/useFeedback', () => ({
  useFeedback: () => ({
    showSuccess: mocks.showSuccess,
    showError: mocks.showError,
    confirm: mocks.confirm,
  }),
}))

vi.mock('../../Composables/useRegistroCooperativa', () => ({
  useRegistroCooperativa: () => ({
    registrando: false,
    error: { value: '' },
    registrarCooperativa: mocks.registrarCooperativa,
    descartarPendiente: mocks.descartarPendiente,
  }),
}))

vi.mock('../../Composables/useOperacionRemota', () => ({
  useOperacionRemota: () => ({
    error: mocks.errorRemoto,
    consultarDependenciasCooperativa: mocks.consultarDependenciasCooperativa,
    dependenciasBloqueantes: mocks.dependenciasBloqueantes,
    eliminarCooperativaRemota: mocks.eliminarCooperativaRemota,
  }),
}))

vi.mock('../../../Infrastructure/Repositories/SupabasePublicidadesRepository', () => ({
  SupabasePublicidadesRepository: class {
    obtenerLimite = mocks.obtenerLimitePublicidad
    actualizarLimite = mocks.actualizarLimitePublicidad
  },
}))

function montarVista() {
  return mount(CooperativasAdmin, {
    global: { stubs: { teleport: true } },
  })
}

function buscarBoton(wrapper: ReturnType<typeof montarVista>, texto: string) {
  return wrapper.findAll('button').find((boton) => boton.text().includes(texto))
}

function botonExacto(wrapper: ReturnType<typeof montarVista>, texto: string) {
  return wrapper.findAll('button').find((boton) => boton.text().trim() === texto)
}

async function llegarAlPasoDos(wrapper: ReturnType<typeof montarVista>) {
  await wrapper.find('#coop-ruc').setValue('1791234567001')
  await wrapper.find('#coop-nombre').setValue('Cooperativa Nueva')
  await buscarBoton(wrapper, 'Siguiente')?.trigger('click')
}

const resumenVacio = {
  buses: 0,
  grupos: 0,
  frecuencias: 0,
  hojasRuta: 0,
  usuarios: 0,
}

beforeEach(() => {
  mocks.registrarCooperativa.mockReset()
  mocks.descartarPendiente.mockReset()
  mocks.showSuccess.mockReset()
  mocks.showError.mockReset()
  mocks.confirm.mockReset()
  mocks.consultarDependenciasCooperativa.mockReset()
  mocks.dependenciasBloqueantes.mockReset()
  mocks.eliminarCooperativaRemota.mockReset()
  mocks.eliminarCooperativaLocal.mockReset()
  mocks.obtenerLimitePublicidad.mockReset()
  mocks.actualizarLimitePublicidad.mockReset()
  mocks.errorRemoto.value = ''

  mocks.registrarCooperativa.mockResolvedValue({ id: 7, nombre: 'Cooperativa Nueva' })
  mocks.obtenerLimitePublicidad.mockResolvedValue(0)
  mocks.actualizarLimitePublicidad.mockResolvedValue(undefined)
  mocks.cooperativas.splice(
    0,
    mocks.cooperativas.length,
    { id: 1, nombre: 'Cooperativa Demo Boletería', ruc: '1799999999001', estado: 'Activa' },
    { id: 7, nombre: 'Cooperativa Nueva', ruc: '1791234567001', estado: 'Activa' },
  )
  mocks.consultarDependenciasCooperativa.mockResolvedValue(resumenVacio)
  mocks.dependenciasBloqueantes.mockImplementation((resumen: any) => {
    const motivos: string[] = []
    if (resumen.buses > 0) motivos.push(`${resumen.buses} bus(es) registrado(s)`)
    if (resumen.grupos > 0) motivos.push(`${resumen.grupos} grupo(s) operativo(s)`)
    if (resumen.frecuencias > 0) motivos.push(`${resumen.frecuencias} frecuencia(s) activa(s)`)
    if (resumen.hojasRuta > 0) motivos.push(`${resumen.hojasRuta} hoja(s) de ruta`)
    return motivos
  })
  mocks.eliminarCooperativaRemota.mockResolvedValue(true)
  mocks.confirm.mockResolvedValue(true)
})

describe('CooperativasAdmin', () => {
  it('pide contraseña en el paso 2 y registra al administrador con ella', async () => {
    const wrapper = montarVista()
    await buscarBoton(wrapper, 'Nueva cooperativa')?.trigger('click')
    await llegarAlPasoDos(wrapper)

    expect(wrapper.find('#coop-admin-password').exists()).toBe(true)
    expect(wrapper.find('#coop-admin-confirm').exists()).toBe(true)

    await wrapper.find('#coop-admin-nombres').setValue('María Fernanda')
    await wrapper.find('#coop-admin-apellidos').setValue('Gómez Silva')
    await wrapper.find('#coop-admin-cedula').setValue('1710034065')
    await wrapper.find('#coop-admin-email').setValue('admin@nueva.ec')
    await wrapper.find('#coop-admin-password').setValue('Demo1234!')
    await wrapper.find('#coop-admin-confirm').setValue('Demo1234!')

    await buscarBoton(wrapper, 'Finalizar registro')?.trigger('click')
    await flushPromises()

    expect(mocks.registrarCooperativa).toHaveBeenCalledTimes(1)
    expect(mocks.registrarCooperativa).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Cooperativa Nueva', ruc: '1791234567001' }),
      expect.objectContaining({
        email: 'admin@nueva.ec',
        password: 'Demo1234!',
      }),
    )
    expect(mocks.showSuccess).toHaveBeenCalledWith(
      expect.stringContaining('usuario administrador admin@nueva.ec registrados'),
    )
  })

  it('no registra nada si la confirmación de contraseña no coincide', async () => {
    const wrapper = montarVista()
    await buscarBoton(wrapper, 'Nueva cooperativa')?.trigger('click')
    await llegarAlPasoDos(wrapper)

    await wrapper.find('#coop-admin-nombres').setValue('María Fernanda')
    await wrapper.find('#coop-admin-apellidos').setValue('Gómez Silva')
    await wrapper.find('#coop-admin-cedula').setValue('1710034065')
    await wrapper.find('#coop-admin-email').setValue('admin@nueva.ec')
    await wrapper.find('#coop-admin-password').setValue('Demo1234!')
    await wrapper.find('#coop-admin-confirm').setValue('OtraClave123!')

    await buscarBoton(wrapper, 'Finalizar registro')?.trigger('click')
    await flushPromises()

    expect(mocks.registrarCooperativa).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Revisa la contraseña del administrador')
  })

  it('muestra las dependencias y bloquea la baja si la cooperativa tiene buses', async () => {
    mocks.consultarDependenciasCooperativa.mockResolvedValue({
      ...resumenVacio,
      buses: 2,
      usuarios: 1,
    })

    const wrapper = montarVista()
    const botonesEliminar = wrapper.findAll('button').filter((b) => b.text().trim() === 'Eliminar')
    await botonesEliminar[1].trigger('click')
    await flushPromises()

    expect(mocks.consultarDependenciasCooperativa).toHaveBeenCalledWith(7)
    expect(wrapper.text()).toContain('No se puede eliminar esta cooperativa')
    expect(wrapper.text()).toContain('2 bus(es) registrado(s)')
    expect(botonExacto(wrapper, 'Eliminar definitivamente')).toBeUndefined()

    await botonExacto(wrapper, 'Entendido')?.trigger('click')
    expect(mocks.eliminarCooperativaRemota).not.toHaveBeenCalled()
    expect(mocks.eliminarCooperativaLocal).not.toHaveBeenCalled()
  })

  it('pide confirmación y borra primero en Supabase antes del store local', async () => {
    const wrapper = montarVista()
    const botonesEliminar = wrapper.findAll('button').filter((b) => b.text().trim() === 'Eliminar')
    await botonesEliminar[1].trigger('click')
    await flushPromises()

    await botonExacto(wrapper, 'Eliminar definitivamente')?.trigger('click')
    await flushPromises()

    expect(mocks.confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Eliminar cooperativa',
        confirmText: 'Eliminar definitivamente',
      }),
    )
    expect(mocks.eliminarCooperativaRemota).toHaveBeenCalledWith(7)
    expect(mocks.eliminarCooperativaLocal).toHaveBeenCalledWith(7)
    expect(mocks.showSuccess).toHaveBeenCalledWith(
      expect.stringContaining('eliminada de Supabase'),
    )
  })

  it('no borra nada si el usuario cancela la confirmación', async () => {
    mocks.confirm.mockResolvedValue(false)
    const wrapper = montarVista()
    const botonesEliminar = wrapper.findAll('button').filter((b) => b.text().trim() === 'Eliminar')
    await botonesEliminar[1].trigger('click')
    await flushPromises()

    await botonExacto(wrapper, 'Eliminar definitivamente')?.trigger('click')
    await flushPromises()

    expect(mocks.eliminarCooperativaRemota).not.toHaveBeenCalled()
    expect(mocks.eliminarCooperativaLocal).not.toHaveBeenCalled()
  })

  it('no toca el store local si falla el DELETE remoto', async () => {
    mocks.eliminarCooperativaRemota.mockResolvedValue(false)
    mocks.errorRemoto.value = 'No se pudo eliminar la cooperativa en Supabase.'
    const wrapper = montarVista()
    const botonesEliminar = wrapper.findAll('button').filter((b) => b.text().trim() === 'Eliminar')
    await botonesEliminar[1].trigger('click')
    await flushPromises()

    await botonExacto(wrapper, 'Eliminar definitivamente')?.trigger('click')
    await flushPromises()

    expect(mocks.eliminarCooperativaLocal).not.toHaveBeenCalled()
    expect(mocks.showError).toHaveBeenCalledWith(
      'No se pudo eliminar la cooperativa en Supabase.',
    )
  })

  it('oculta el espejo remoto duplicado de la cooperativa demo', () => {
    mocks.cooperativas.push({
      id: 3,
      nombre: 'Cooperativa Demo Boletería',
      ruc: '1799999999001',
      estado: 'Activa',
    })

    const wrapper = montarVista()
    const nombres = wrapper.findAll('h3').map((titulo) => titulo.text())

    expect(nombres).toEqual(['Cooperativa Demo Boletería', 'Cooperativa Nueva'])
    expect(wrapper.text()).not.toContain('Cooperativa Interandina')
  })

  it('permite al superadmin fijar el cupo de publicidades por cooperativa', async () => {
    mocks.cooperativas[1].limitePublicidades = 1
    const wrapper = montarVista()
    await flushPromises()

    const botonesEditarCupo = wrapper.findAll('button').filter((b) => b.text().includes('Editar cupo'))
    await botonesEditarCupo[1].trigger('click')

    const input = wrapper.find('#cupo-publicidad-7')
    await input.setValue('3')
    await buscarBoton(wrapper, 'Guardar cupo')?.trigger('click')
    await flushPromises()

    expect(mocks.actualizarLimitePublicidad).toHaveBeenCalledWith(7, 3)
    expect(mocks.showSuccess).toHaveBeenCalledWith(
      expect.stringContaining('Cupo de publicidades de Cooperativa Nueva actualizado a 3'),
    )
  })
})
