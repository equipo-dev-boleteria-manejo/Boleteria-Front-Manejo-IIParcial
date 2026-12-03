import { describe, expect, it, vi } from 'vitest'
import {
  consultaLoginDesdeBusqueda,
  destinoInicioSesion,
  destinoTrasAutenticacion,
  destinoTrasAutenticacionDesdeLogin,
} from './destinoInicio'

describe('destinos posteriores al inicio de sesión', () => {
  it('envía cada rol a su vista principal', () => {
    expect(destinoInicioSesion('admin.demo@boleteria-demo.com', 'admin')).toBe('/admin/cooperativas')
    expect(destinoInicioSesion('cooperativa.demo@boleteria-demo.com', 'admin')).toBe('/admin/perfil')
    expect(destinoInicioSesion('oficinista.demo@boleteria-demo.com', 'oficinista')).toBe('/dashboard')
    expect(destinoInicioSesion('chofer.demo@boleteria-demo.com', 'chofer')).toBe('/dashboard')
    expect(destinoInicioSesion('cliente.demo@boleteria-demo.com', 'cliente')).toBe('/cliente/comprar-boleto')
    expect(destinoInicioSesion('usuario@demo.com', 'usuario final')).toBe('/cliente/comprar-boleto')
  })

  it('ignora redirecciones externas, relativas o al propio login', () => {
    const contexto = { email: 'cliente.demo@boleteria-demo.com', rol: 'cliente' }
    const destino = '/cliente/comprar-boleto'
    expect(destinoTrasAutenticacion('https://externo.com', contexto)).toBe(destino)
    expect(destinoTrasAutenticacion('buscar', contexto)).toBe(destino)
    expect(destinoTrasAutenticacion('/login', contexto)).toBe(destino)
    expect(destinoTrasAutenticacion(undefined, contexto)).toBe(destino)
  })

  it('respeta una redirección interna permitida para el rol', () => {
    const resolver = vi.fn((ruta: string) => ({
      path: ruta.split('?')[0],
      meta: { public: true },
    }))
    expect(
      destinoTrasAutenticacion(
        '/cliente/perfil?tab=datos',
        { email: 'cliente.demo@boleteria-demo.com', rol: 'cliente' },
        resolver,
      ),
    ).toBe('/cliente/perfil?tab=datos')

    // /buscar es público, pero jamás el destino posterior al login.
    expect(
      destinoTrasAutenticacion(
        '/buscar?origen=Quito',
        { email: 'cliente.demo@boleteria-demo.com', rol: 'cliente' },
        resolver,
      ),
    ).toBe('/cliente/comprar-boleto')
  })

  it('descarta redirecciones a módulos de otro rol o solo superadmin', () => {
    const resolver = (ruta: string) => {
      const path = ruta.split('?')[0]
      if (path === '/admin/cooperativas') {
        return { path, meta: { superadmin: true } }
      }
      if (path === '/oficinista/venta-boletos') {
        return { path, meta: { roles: ['oficinista'] } }
      }
      return { path, meta: {} }
    }

    expect(
      destinoTrasAutenticacion(
        '/admin/cooperativas',
        { email: 'cliente.demo@boleteria-demo.com', rol: 'cliente' },
        resolver,
      ),
    ).toBe('/cliente/comprar-boleto')
    expect(
      destinoTrasAutenticacion(
        '/oficinista/venta-boletos',
        { email: 'chofer.demo@boleteria-demo.com', rol: 'chofer' },
        resolver,
      ),
    ).toBe('/dashboard')
    expect(
      destinoTrasAutenticacion(
        '/admin/cooperativas',
        { email: 'admin.demo@boleteria-demo.com', rol: 'admin' },
        resolver,
      ),
    ).toBe('/admin/cooperativas')
  })

  it('conserva los filtros de la búsqueda pública en la query del login', () => {
    expect(
      consultaLoginDesdeBusqueda({
        origen: 'Quito',
        destino: 'Guayaquil',
        fecha: '2099-01-01',
        pasajeros: 2,
        cooperativa: '',
      }),
    ).toEqual({
      contexto: 'busqueda-publica',
      origen: 'Quito',
      destino: 'Guayaquil',
      fecha: '2099-01-01',
      pasajeros: '2',
    })
  })

  it('no devuelve a /buscar tras iniciar sesión desde la búsqueda pública', () => {
    const consulta = {
      ...consultaLoginDesdeBusqueda({
        origen: 'Quito',
        destino: 'Guayaquil',
        fecha: '2099-01-01',
        pasajeros: 2,
      }),
      // El enlace anterior dejaba este redirect; debe ignorarse.
      redirect: '/buscar?origen=Quito',
    }

    expect(
      destinoTrasAutenticacionDesdeLogin(
        consulta,
        { email: 'cliente.demo@boleteria-demo.com', rol: 'cliente' },
      ),
    ).toBe('/cliente/comprar-boleto?origen=Quito&destino=Guayaquil&fecha=2099-01-01&pasajeros=2')

    // Aun sin la marca de contexto, un redirect a /buscar nunca es destino.
    expect(
      destinoTrasAutenticacionDesdeLogin(
        { redirect: '/buscar?origen=Quito&destino=Guayaquil' },
        { email: 'cliente.demo@boleteria-demo.com', rol: 'cliente' },
      ),
    ).toBe('/cliente/comprar-boleto')

    expect(
      destinoTrasAutenticacionDesdeLogin(consulta, {
        email: 'chofer.demo@boleteria-demo.com',
        rol: 'chofer',
      }),
    ).toBe('/dashboard')
    expect(
      destinoTrasAutenticacionDesdeLogin(consulta, {
        email: 'admin.demo@boleteria-demo.com',
        rol: 'admin',
      }),
    ).toBe('/admin/cooperativas')
  })
})
