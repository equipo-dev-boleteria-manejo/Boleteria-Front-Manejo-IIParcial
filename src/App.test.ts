// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from './App.vue'
import { useAuthStore } from './Presentation/Store/authStore'

vi.mock('./Presentation/Components/AppLayout.vue', () => ({
  default: { template: '<div data-test="layout-panel">PANEL INTERNO</div>' },
}))

describe('portada pública', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('muestra el index sin el panel interno aunque exista una sesión activa', async () => {
    const authStore = useAuthStore()
    authStore.user = {
      id: 'usr-1',
      email: 'cliente.demo@boleteria-demo.com',
      rol: 'cliente',
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/',
          name: 'Inicio',
          meta: { public: true },
          component: { template: '<div data-test="index-publico">PORTADA PÚBLICA</div>' },
        },
      ],
    })
    await router.push('/')
    await router.isReady()

    const wrapper = mount(App, {
      global: {
        plugins: [router],
        stubs: { NotificationSystem: true },
      },
    })

    expect(wrapper.find('[data-test="index-publico"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="layout-panel"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('PANEL INTERNO')
  })
})
