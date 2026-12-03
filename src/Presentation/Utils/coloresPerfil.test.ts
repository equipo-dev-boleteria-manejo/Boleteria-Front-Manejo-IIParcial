import { describe, expect, it } from 'vitest'
import { claveTemaUsuario, paletaCooperativa, temaUsuario } from './coloresPerfil'

describe('coloresPerfil', () => {
  it('asigna una paleta distinta según el rol', () => {
    const superadmin = temaUsuario({ id: 'u1', email: 'admin.demo@boleteria-demo.com', rol: 'admin' })
    const cliente = temaUsuario({ id: 'u2', email: 'cliente.demo@boleteria-demo.com', rol: 'cliente' })
    const chofer = temaUsuario({ id: 'u3', email: 'chofer@cooperativa.ec', rol: 'chofer' })

    expect(superadmin.clave).toBe('superadmin')
    expect(cliente.clave).toBe('cliente')
    expect(chofer.clave).toBe('chofer')
    expect(claveTemaUsuario({ rol: 'encargado' })).toBe('oficinista')
    expect(claveTemaUsuario({ rol: 'ayudante' })).toBe('chofer')
    expect(new Set([superadmin.sidebarFrom, cliente.sidebarFrom, chofer.sidebarFrom]).size).toBe(3)
  })

  it('varía el color del avatar entre usuarios del mismo rol y es estable', () => {
    const ana = temaUsuario({ id: 'usr-ana', email: 'ana@correo.ec', rol: 'cliente' })
    const luis = temaUsuario({ id: 'usr-luis', email: 'luis@correo.ec', rol: 'cliente' })
    const anaRepetido = temaUsuario({ id: 'usr-ana', email: 'ana@correo.ec', rol: 'cliente' })

    expect(ana.avatarFrom).not.toBe(luis.avatarFrom)
    expect(ana.avatarFrom).toBe(anaRepetido.avatarFrom)
    expect(claveTemaUsuario(null)).toBe('invitado')
  })

  it('deriva la paleta del panel lateral desde los colores de la cooperativa', () => {
    const primera = paletaCooperativa('#ff0000', '#00ff00')
    const segunda = paletaCooperativa('#123456', '#abcdef')

    expect(primera.clave).toBe('cooperativa')
    expect(primera.avatarFrom).toBe('#ff0000')
    expect(primera.avatarTo).toBe('#00ff00')
    expect(primera.sidebarFrom).toMatch(/^#[0-9a-f]{6}$/)
    expect(primera.sidebarTo).not.toBe(segunda.sidebarTo)
  })
})
