import { describe, expect, it, vi } from 'vitest'
import {
  coincideDisponibilidadExacta,
  ObtenerAsientosLibresPorRuta,
} from './ObtenerAsientosLibresPorRuta'
import type { IBoletosRepository } from '../../Domain/Repositories/IBoletosRepository'

describe('ObtenerAsientosLibresPorRuta', () => {
  it('cuenta los asientos ocupados por ruta sin repetir consultas', async () => {
    const obtenerAsientosOcupadosPorRuta = vi
      .fn()
      .mockResolvedValueOnce([1, 2])
      .mockResolvedValueOnce([5])
    const repo = { obtenerAsientosOcupadosPorRuta } as unknown as IBoletosRepository
    const caso = new ObtenerAsientosLibresPorRuta(repo)

    const resultado = await caso.ejecutar([10, 10, 20, undefined, 0, 20])

    expect(resultado).toEqual({ 10: 2, 20: 1 })
    expect(obtenerAsientosOcupadosPorRuta).toHaveBeenCalledTimes(2)
    expect(obtenerAsientosOcupadosPorRuta).toHaveBeenNthCalledWith(1, 10)
    expect(obtenerAsientosOcupadosPorRuta).toHaveBeenNthCalledWith(2, 20)
  })

  it('no consulta nada si no hay rutas válidas', async () => {
    const obtenerAsientosOcupadosPorRuta = vi.fn()
    const repo = { obtenerAsientosOcupadosPorRuta } as unknown as IBoletosRepository
    const caso = new ObtenerAsientosLibresPorRuta(repo)

    expect(await caso.ejecutar([])).toEqual({})
    expect(obtenerAsientosOcupadosPorRuta).not.toHaveBeenCalled()
  })

  it('cuando se pide exactitud solo devuelve rutas con esa cantidad de libres', async () => {
    const obtenerAsientosOcupadosPorRuta = vi
      .fn()
      .mockResolvedValueOnce([1, 2]) // ruta 10: 4 - 2 = 2 libres
      .mockResolvedValueOnce([1]) // ruta 20: 4 - 1 = 3 libres
    const repo = { obtenerAsientosOcupadosPorRuta } as unknown as IBoletosRepository
    const caso = new ObtenerAsientosLibresPorRuta(repo)

    const exactos = await caso.ejecutar([10, 20], {
      requeridos: 2,
      capacidadPorRuta: { 10: 4, 20: 4 },
    })

    expect(exactos).toEqual({ 10: 2 })
  })

  it('usa === para la regla de disponibilidad exacta', () => {
    expect(coincideDisponibilidadExacta(2, 2)).toBe(true)
    expect(coincideDisponibilidadExacta(3, 2)).toBe(false)
    expect(coincideDisponibilidadExacta(1, 2)).toBe(false)
  })
})
