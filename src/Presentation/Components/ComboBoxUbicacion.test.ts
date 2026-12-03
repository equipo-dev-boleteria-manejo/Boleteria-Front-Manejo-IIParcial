// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ComboBoxUbicacion from './ComboBoxUbicacion.vue'

const opciones = ['Tungurahua - Baños', 'Pichincha - Quito', 'Chimborazo - Riobamba']

const montar = (modelValue = '') =>
  mount(ComboBoxUbicacion, { props: { id: 'combo-ubicacion', modelValue, opciones } })

describe('ComboBoxUbicacion', () => {
  it('filtra por texto sin distinguir tildes ni mayúsculas', async () => {
    const wrapper = montar()
    const input = wrapper.find('#combo-ubicacion')

    await input.setValue('BANOS')

    expect(wrapper.findAll('[role="option"]').map((opcion) => opcion.text())).toEqual([
      'Tungurahua - Baños',
    ])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['BANOS'])
  })

  it('selecciona una opción con el formato Provincia - Cantón', async () => {
    const wrapper = montar()

    await wrapper.find('#combo-ubicacion').trigger('focus')
    await wrapper.findAll('[role="option"]')[0].trigger('mousedown')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Tungurahua - Baños'])
    expect((wrapper.find('#combo-ubicacion').element as HTMLInputElement).value).toBe('Tungurahua - Baños')
    expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false)
  })

  it('permite elegir con el teclado y muestra todas las opciones al enfocar', async () => {
    const wrapper = montar()

    await wrapper.find('#combo-ubicacion').trigger('focus')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(3)

    await wrapper.find('#combo-ubicacion').trigger('keydown.down')
    await wrapper.find('#combo-ubicacion').trigger('keydown.down')
    await wrapper.find('#combo-ubicacion').trigger('keydown.enter')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Pichincha - Quito'])
  })

  it('sin coincidencias avisa en lugar de dejar la lista vacía sin explicación', async () => {
    const wrapper = montar()

    await wrapper.find('#combo-ubicacion').setValue('No existe')

    expect(wrapper.text()).toContain('No hay ubicaciones que coincidan con la búsqueda.')
  })
})
