// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useNotificacionesStore, formatearFechaNotificacion } from './notificacionesStore'

const USUARIO = { id: 'usr-cliente', email: 'cliente.demo@boleteria-demo.com' }

describe('notificacionesStore', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('siembra avisos iniciales y cuenta los no leídos', () => {
    const store = useNotificacionesStore()
    store.cargar(USUARIO)

    expect(store.total).toBe(3)
    expect(store.totalNoLeidas).toBe(3)
  })

  it.each([
    {
      rol: 'chofer',
      email: 'chofer.demo@boleteria-demo.com',
      titulo: 'Tienes rutas asignadas',
      ruta: '/chofer/mis-rutas',
      noEsperado: '/cliente/metodos-pago',
    },
    {
      rol: 'oficinista',
      email: 'oficinista.demo@boleteria-demo.com',
      titulo: 'Transferencias por aprobar',
      ruta: '/oficinista/aprobar-pagos',
      noEsperado: '/cliente/mis-boletos',
    },
  ])('siembra avisos operativos para $rol', (datos) => {
    const store = useNotificacionesStore()
    store.cargar({ id: `usr-${datos.rol}`, email: datos.email, rol: datos.rol })

    const rutas = store.items.map((item) => item.ruta)
    expect(store.items.some((item) => item.titulo === datos.titulo)).toBe(true)
    expect(rutas).toContain(datos.ruta)
    expect(rutas).not.toContain(datos.noEsperado)
  })

  it('crea, marca y elimina notificaciones sin lanzar errores', () => {
    const store = useNotificacionesStore()
    store.cargar(USUARIO)
    const creada = store.crear({ titulo: 'Compra lista', mensaje: 'Tu boleto está emitido.', tipo: 'compra' })

    expect(store.total).toBe(4)
    store.marcarLeida(creada.id)
    expect(store.totalNoLeidas).toBe(3)
    store.marcarTodas()
    expect(store.totalNoLeidas).toBe(0)
    store.eliminar(creada.id)
    expect(store.total).toBe(3)
    store.limpiar()
    expect(store.total).toBe(0)
  })

  it('conserva las notificaciones por usuario al recrear el store', () => {
    const primera = useNotificacionesStore()
    primera.cargar(USUARIO)
    primera.crear({ titulo: 'Pago aprobado', mensaje: 'Revisa tus boletos.', tipo: 'pago' })

    setActivePinia(createPinia())
    const segunda = useNotificacionesStore()
    segunda.cargar(USUARIO)

    expect(segunda.total).toBe(4)
    expect(segunda.items[0].titulo).toBe('Pago aprobado')
  })

  it('formatea fechas relativas y tolera fechas inválidas', () => {
    expect(formatearFechaNotificacion(new Date().toISOString())).toBe('Ahora mismo')
    expect(formatearFechaNotificacion('no-fecha')).toBe('Fecha desconocida')
  })
})
