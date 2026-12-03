// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import VentaBoletos from './VentaBoletos.vue'
import { useAuthStore } from '../../Store/authStore'
import { useOperacionStore } from '../../Store/operacionStore'
import { RolUsuario } from '../../../Domain/Constants/EstadosSistema'

const mocks = vi.hoisted(() => ({
  venderEnVentanilla: vi.fn().mockResolvedValue({ ventaId: 1, total: 0, boletos: [] }),
  asientosSeleccionados: { value: [] as number[] },
  actualizarDatos: vi.fn(),
  pasajerosParaVentanilla: vi.fn(() => []),
  feedback: {
    showSuccess: vi.fn(),
    showError: vi.fn(),
    showWarning: vi.fn(),
    showInfo: vi.fn(),
    confirm: vi.fn(),
  },
}))

vi.mock('../../Composables/useRutas', () => ({
  useRutas: () => ({
    rutas: { value: [] },
    buses: { value: [] },
    frecuencias: { value: [] },
    cargarRutas: vi.fn().mockResolvedValue(undefined),
    cargarBuses: vi.fn().mockResolvedValue(undefined),
    cargarFrecuencias: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('../../Composables/useControlBoletos', () => ({
  useControlBoletos: () => ({
    venderEnVentanilla: mocks.venderEnVentanilla,
    loading: { value: false },
  }),
}))

vi.mock('../../Composables/useSeleccionCompra', () => ({
  useSeleccionCompra: () => ({
    asientosMapa: { value: [] },
    asientosOcupados: { value: [] },
    asientosSeleccionados: mocks.asientosSeleccionados,
    preciosPorTipo: { value: {} },
    loading: { value: false },
    error: { value: '' },
    cantidadSeleccionada: { value: 0 },
    totalBase: { value: 0 },
    totalConDescuentos: { value: 0 },
    ahorro: { value: 0 },
    pasajerosCalculados: { value: [] },
    pasajerosValidos: { value: false },
    cedulasDuplicadas: { value: [] },
    hayCedulasDuplicadas: { value: false },
    cargarMapa: vi.fn(),
    alternarAsiento: vi.fn(),
    actualizarDatos: mocks.actualizarDatos,
    limpiarSeleccion: vi.fn(),
    pasajerosParaVentanilla: mocks.pasajerosParaVentanilla,
  }),
}))

vi.mock('../../Composables/useFeedback', () => ({ useFeedback: () => mocks.feedback }))

function stubs() {
  return {
    InputBase: {
      props: ['modelValue', 'id', 'label', 'error', 'disabled'],
      template:
        '<div><input :id="id" :value="modelValue" :disabled="disabled" @input="$emit(\'update:modelValue\', $event.target.value)" @blur="$emit(\'blur\')" /><span v-if="error">{{ error }}</span></div>',
    },
    SelectFilter: {
      props: ['modelValue', 'disabled', 'options', 'label'],
      template:
        '<select :disabled="disabled" :value="modelValue" @change="$emit(\'update:modelValue\', $event.target.value)"></select>',
    },
    ButtonBase: {
      props: ['disabled', 'loading'],
      template: '<button :disabled="disabled || loading" @click="$emit(\'click\')"><slot /></button>',
    },
    CardBase: { template: '<div><slot /></div>' },
    PaginationControls: { template: '<div />' },
    SelectorAsientos: { template: '<div><slot /></div>' },
    FormularioPasajeros: { template: '<div><slot /></div>' },
    ComprobanteBoletoModal: { template: '<div />' },
    MetricCard: { props: ['title'], template: '<div>{{ title }}</div>' },
  }
}

async function montar() {
  const wrapper = mount(VentaBoletos, { global: { stubs: stubs() } })
  await flushPromises()
  return wrapper
}

function botonBuscar(wrapper: Awaited<ReturnType<typeof montar>>) {
  const boton = wrapper.findAll('button').find((item) => item.text().includes('Buscar'))
  expect(boton, 'debe existir el botón Buscar').toBeDefined()
  return boton!
}

describe('Venta en Ventanilla', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.asientosSeleccionados.value = []
    setActivePinia(createPinia())
    const auth = useAuthStore()
    auth.user = {
      id: 'usr-oficinista',
      email: 'oficinista.demo@boleteria-demo.com',
      rol: RolUsuario.OFICINISTA,
      nombre: 'Ana Oficinista',
    }
  })

  it('abre con una cabecera de caja y el progreso de la venta', async () => {
    const wrapper = await montar()

    const texto = wrapper.text()
    expect(texto).toContain('Venta en Ventanilla')
    expect(texto).toContain('Punto de atención en terminal')
    expect(texto).toContain('Ana Oficinista')
    expect(texto).toContain('Buscar salida')
    expect(texto).toContain('Cobro y boleto')
    expect(texto).toContain('Buscar salida para la venta')
    expect(texto).toContain('Salidas disponibles')
    expect(texto).not.toContain('Rutas disponibles')
  })

  it('pide la cédula primero y mantiene la búsqueda y los filtros bloqueados sin ella', async () => {
    const wrapper = await montar()
    const cedula = wrapper.find('#cedula-principal-venta')

    expect(cedula.exists()).toBe(true)
    expect(wrapper.text()).toContain('Ingresa una cédula ecuatoriana válida')
    expect(wrapper.text()).toContain('⏳ Cédula pendiente')
    expect(botonBuscar(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('select').every((select) => select.attributes('disabled') !== undefined)).toBe(true)
  })

  it('rechaza una cédula incompleta y avisa al intentar buscar', async () => {
    const wrapper = await montar()
    const cedula = wrapper.find('#cedula-principal-venta')

    await cedula.setValue('123')
    await cedula.trigger('blur')
    await botonBuscar(wrapper).trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('La cédula debe tener 10 o 13 dígitos.')
    expect(botonBuscar(wrapper).attributes('disabled')).toBeDefined()
  })

  it('con cédula válida habilita la venta, localiza al cliente y precarga sus datos', async () => {
    const operacion = useOperacionStore()
    operacion.registrarCliente({
      cedula: '1712345678001',
      nombres: 'Carlos',
      apellidos: 'Ruiz',
      email: 'carlos@example.com',
      telefono: '0999999999',
    })
    mocks.asientosSeleccionados.value = [12]
    const wrapper = await montar()

    await wrapper.find('#cedula-principal-venta').setValue('1712345678001')
    await flushPromises()

    expect(wrapper.text()).toContain('✅ Cédula verificada')
    expect(wrapper.text()).toContain('Carlos Ruiz')
    expect(wrapper.text()).not.toContain('Ingresa una cédula ecuatoriana válida')
    expect(botonBuscar(wrapper).attributes('disabled')).toBeUndefined()
    expect(wrapper.findAll('select').every((select) => select.attributes('disabled') === undefined)).toBe(true)
    expect(mocks.actualizarDatos).toHaveBeenCalledWith(
      12,
      expect.objectContaining({
        cedula: '1712345678001',
        nombres: 'Carlos',
        apellidos: 'Ruiz',
      }),
    )
  })
})
