// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import HojaRutaAutomatizada from './HojaRutaAutomatizada.vue'
import { useAuthStore } from '../../Store/authStore'
import { useOperacionStore } from '../../Store/operacionStore'

const feedback = vi.hoisted(() => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
  confirm: vi.fn().mockResolvedValue(true),
}))

vi.mock('../../Composables/useFeedback', () => ({ useFeedback: () => feedback }))

const remoto = vi.hoisted(() => ({
  sincronizarGruposYBuses: vi.fn().mockResolvedValue(true),
  sincronizarFrecuencias: vi.fn().mockResolvedValue(true),
  sincronizarHojasRuta: vi.fn().mockResolvedValue(true),
  guardarHojaRemota: vi.fn().mockResolvedValue(true),
  actualizarEstadoHojaRemota: vi.fn().mockResolvedValue(true),
  actualizarCeldaRemota: vi.fn().mockResolvedValue(true),
  eliminarHojaRemota: vi.fn().mockResolvedValue(true),
  error: { value: '' },
}))

const configuracion = vi.hoisted(() => ({ supabaseConfigurado: false }))

vi.mock('../../Composables/useOperacionRemota', () => ({ useOperacionRemota: () => remoto }))
vi.mock('../../Utils/configuracion', () => ({
  get supabaseConfigurado() {
    return configuracion.supabaseConfigurado
  },
}))

const FECHA = '2026-11-29'

async function montar() {
  const wrapper = mount(HojaRutaAutomatizada, {
    global: { stubs: { teleport: true } },
  })
  await nextTick()
  await flushPromises()
  await nextTick()
  await nextTick()
  return wrapper
}

function boton(wrapper: Awaited<ReturnType<typeof montar>>, texto: string) {
  const encontrado = wrapper.findAll('button').find((item) => item.text().includes(texto))
  if (!encontrado) throw new Error(`No se encontró el botón "${texto}"`)
  return encontrado
}

describe('HojaRutaAutomatizada', () => {
  let operacion: ReturnType<typeof useOperacionStore>

  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    configuracion.supabaseConfigurado = false
    feedback.confirm.mockResolvedValue(true)
    remoto.sincronizarGruposYBuses.mockResolvedValue(true)
    remoto.sincronizarFrecuencias.mockResolvedValue(true)
    remoto.sincronizarHojasRuta.mockResolvedValue(true)
    remoto.guardarHojaRemota.mockResolvedValue(true)
    remoto.actualizarEstadoHojaRemota.mockResolvedValue(true)
    remoto.actualizarCeldaRemota.mockResolvedValue(true)
    remoto.eliminarHojaRemota.mockResolvedValue(true)
    remoto.error.value = ''
    setActivePinia(createPinia())

    const auth = useAuthStore()
    auth.user = {
      id: 'usr-coop',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: 'admin',
      cooperativaId: 1,
    }
    auth.ready = true
    operacion = useOperacionStore()
  })

  it('genera un borrador con matriz, descansos y acción final explicita', async () => {
    const wrapper = await montar()

    expect(wrapper.find('#hoja-grupo').exists()).toBe(true)
    expect(wrapper.find('#hoja-fecha-inicio').exists()).toBe(true)
    expect(wrapper.text()).toContain('N frecuencias → N + 2 buses')
    expect(wrapper.text()).toContain('Borrador · no vendible')
    expect(wrapper.text()).toContain('Publicada · Visible y bloqueada')

    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await wrapper.find('#hoja-dias').setValue('8')
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas).toHaveLength(1)
    expect(wrapper.text()).toContain('Descanso rotativo')
    expect(wrapper.text()).toContain('Borrador')
    expect(wrapper.text()).toContain('Guardar hoja final')
    expect(feedback.showSuccess).toHaveBeenCalledWith(expect.stringContaining('Borrador generado'))
  })

  it('permite pasar de borrador a guardada y luego a publicada', async () => {
    const wrapper = await montar()
    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()

    const hoja = operacion.hojas[0]
    expect(hoja.estado).toBe('Borrador')
    expect(operacion.ventaHabilitada(1, FECHA, hoja.celdas[0].frecuenciaId)).toBe(false)

    await boton(wrapper, 'Guardar hoja final').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas[0].estado).toBe('Guardada')
    expect(operacion.ventaHabilitada(1, FECHA, hoja.celdas[0].frecuenciaId)).toBe(false)

    await boton(wrapper, 'Publicar').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas[0].estado).toBe('Publicada')
    expect(wrapper.text()).toContain('Publicada')
    expect(wrapper.find('#hoja-grupo').attributes('disabled')).toBeUndefined()
  })

  it('permite volver a borrador desde una hoja guardada y deshabilita la venta', async () => {
    const wrapper = await montar()
    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()

    const hoja = operacion.hojas[0]
    await boton(wrapper, 'Guardar hoja final').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas[0].estado).toBe('Guardada')
    expect(boton(wrapper, 'Volver a Borrador').exists()).toBe(true)
    expect(operacion.ventaHabilitada(1, FECHA, hoja.celdas[0].frecuenciaId)).toBe(false)

    await boton(wrapper, 'Volver a Borrador').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas[0].estado).toBe('Borrador')
    expect(operacion.ventaHabilitada(1, FECHA, hoja.celdas[0].frecuenciaId)).toBe(false)
    expect(wrapper.text()).toContain('Borrador · no vendible')
  })

  it('con la hoja publicada bloquea generar, guardar, publicar y el registro de incidencias', async () => {
    const wrapper = await montar()
    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()
    await boton(wrapper, 'Guardar hoja final').trigger('click')
    await flushPromises()
    await nextTick()
    await boton(wrapper, 'Publicar').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas[0].estado).toBe('Publicada')
    expect(boton(wrapper, 'Generar borrador').attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('button').some((item) => item.text().includes('Guardar hoja final'))).toBe(false)
    expect(wrapper.findAll('button').some((item) => item.text().includes('Volver a Borrador'))).toBe(false)
    expect(wrapper.find('#incidente-bus').exists()).toBe(false)
    expect(wrapper.findAll('button').some((item) => item.text().includes('Registrar y poner en parada'))).toBe(false)
  })

  it('registra incidencias informativas sin alterar la hoja', async () => {
    const wrapper = await montar()
    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()

    const hoja = operacion.hojas[0]
    const celdasAntes = JSON.stringify(hoja.celdas)

    await wrapper.find('#incidente-detalle').setValue('Bus en revisión mecánica')
    await boton(wrapper, 'Registrar y poner en parada').trigger('click')
    await flushPromises()
    await nextTick()

    expect(wrapper.text()).toContain('Bus en revisión mecánica')
    expect(JSON.stringify(operacion.hojas[0].celdas)).toBe(celdasAntes)
    expect(operacion.incidentesDeHoja(hoja.id)).toHaveLength(1)
    expect(feedback.showSuccess).toHaveBeenCalledWith(expect.stringContaining('la hoja no se modificó'))
  })

  it('muestra un skeleton mientras sincroniza buses, frecuencias y hojas desde Supabase', async () => {
    configuracion.supabaseConfigurado = true
    let resolver: ((ok: boolean) => void) | undefined
    remoto.sincronizarGruposYBuses.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          resolver = resolve
        }),
    )

    const wrapper = mount(HojaRutaAutomatizada, {
      global: { stubs: { teleport: true } },
    })
    await nextTick()

    expect(wrapper.find('[data-test="skeleton-operacion"]').exists()).toBe(true)
    resolver?.(true)
    await flushPromises()
    await nextTick()

    expect(wrapper.find('[data-test="skeleton-operacion"]').exists()).toBe(false)
    expect(remoto.sincronizarHojasRuta).toHaveBeenCalledWith(1)
  })

  it('pide confirmación para eliminar y no borra la hoja si se cancela', async () => {
    const wrapper = await montar()
    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()

    feedback.confirm.mockResolvedValueOnce(false)
    await boton(wrapper, 'Eliminar').trigger('click')
    await flushPromises()
    await nextTick()

    expect(feedback.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Eliminar hoja de ruta' }),
    )
    expect(operacion.hojas).toHaveLength(1)

    feedback.confirm.mockResolvedValueOnce(true)
    await boton(wrapper, 'Eliminar').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas).toHaveLength(0)
    expect(feedback.showSuccess).toHaveBeenCalledWith('Hoja de ruta eliminada.')
  })

  it('persiste en Supabase la generación, el guardado y la publicación de la hoja', async () => {
    configuracion.supabaseConfigurado = true
    const wrapper = await montar()
    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()

    const hoja = operacion.hojas[0]
    expect(remoto.guardarHojaRemota).toHaveBeenCalledWith(
      expect.objectContaining({ id: hoja.id, estado: 'Borrador', fechaInicio: FECHA }),
    )

    await boton(wrapper, 'Guardar hoja final').trigger('click')
    await flushPromises()
    await nextTick()
    expect(remoto.actualizarEstadoHojaRemota).toHaveBeenCalledWith(hoja.id, 'Guardada')

    await boton(wrapper, 'Publicar').trigger('click')
    await flushPromises()
    await nextTick()
    expect(remoto.actualizarEstadoHojaRemota).toHaveBeenCalledWith(hoja.id, 'Publicada')
  })

  it('revierte el estado local si Supabase rechaza la publicación', async () => {
    configuracion.supabaseConfigurado = true
    const wrapper = await montar()
    await wrapper.find('#hoja-fecha-inicio').setValue(FECHA)
    await boton(wrapper, 'Generar borrador').trigger('click')
    await flushPromises()
    await nextTick()
    await boton(wrapper, 'Guardar hoja final').trigger('click')
    await flushPromises()
    await nextTick()

    remoto.actualizarEstadoHojaRemota.mockResolvedValueOnce(false)
    remoto.error.value = 'Supabase rechazó la publicación.'
    await boton(wrapper, 'Publicar').trigger('click')
    await flushPromises()
    await nextTick()

    expect(operacion.hojas[0].estado).toBe('Guardada')
    expect(feedback.showError).toHaveBeenCalledWith('Supabase rechazó la publicación.')
  })
})
