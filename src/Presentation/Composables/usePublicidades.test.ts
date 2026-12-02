import { describe, expect, it, vi } from 'vitest'
import { usePublicidades } from './usePublicidades'

function crearRepoMock(overrides: Record<string, any> = {}) {
  return {
    obtenerLimite: vi.fn().mockResolvedValue(2),
    actualizarLimite: vi.fn().mockResolvedValue(undefined),
    listarPorCooperativa: vi.fn().mockResolvedValue([]),
    contarActivas: vi.fn().mockResolvedValue(0),
    obtenerPorFrecuencia: vi.fn().mockResolvedValue(null),
    activar: vi.fn().mockImplementation(async (cooperativaId: number, frecuenciaId: number) => ({
      id: 99,
      cooperativaId,
      frecuenciaId,
      estado: true,
      createdAt: '2026-01-01T00:00:00Z',
    })),
    desactivar: vi.fn().mockResolvedValue(undefined),
    listarDestacadasPortada: vi.fn().mockResolvedValue([]),
    ...overrides,
  }
}

describe('usePublicidades', () => {
  it('carga límite y publicidades de la cooperativa', async () => {
    const repo = crearRepoMock({
      obtenerLimite: vi.fn().mockResolvedValue(3),
      listarPorCooperativa: vi.fn().mockResolvedValue([
        { id: 1, cooperativaId: 7, frecuenciaId: 10, estado: true, createdAt: '' },
        { id: 2, cooperativaId: 7, frecuenciaId: 11, estado: false, createdAt: '' },
      ]),
    })
    const { cargarEstado, limite, cupoUsado, cupoDisponible, esDestacada } = usePublicidades(repo as any)

    await cargarEstado(7)

    expect(limite.value).toBe(3)
    expect(cupoUsado.value).toBe(1)
    expect(cupoDisponible.value).toBe(2)
    expect(esDestacada(10)).toBe(true)
    expect(esDestacada(11)).toBe(false)
  })

  it('bloquea al destacar cuando la cooperativa no tiene cupos', async () => {
    const repo = crearRepoMock({ obtenerLimite: vi.fn().mockResolvedValue(0) })
    const { cargarEstado, alternarDestacada, error } = usePublicidades(repo as any)

    await cargarEstado(7)
    const resultado = await alternarDestacada(7, 10)

    expect(resultado.ok).toBe(false)
    expect(resultado.mensaje).toMatch(/no tiene cupos/i)
    expect(error.value).toMatch(/no tiene cupos/i)
    expect(repo.activar).not.toHaveBeenCalled()
  })

  it('bloquea al destacar cuando el cupo está agotado', async () => {
    const repo = crearRepoMock({
      obtenerLimite: vi.fn().mockResolvedValue(2),
      listarPorCooperativa: vi.fn().mockResolvedValue([
        { id: 1, cooperativaId: 7, frecuenciaId: 10, estado: true, createdAt: '' },
        { id: 2, cooperativaId: 7, frecuenciaId: 11, estado: true, createdAt: '' },
      ]),
    })
    const { cargarEstado, alternarDestacada } = usePublicidades(repo as any)

    await cargarEstado(7)
    const resultado = await alternarDestacada(7, 12)

    expect(resultado.ok).toBe(false)
    expect(resultado.mensaje).toMatch(/Cupo agotado/i)
    expect(repo.activar).not.toHaveBeenCalled()
  })

  it('desactiva una frecuencia ya destacada', async () => {
    const repo = crearRepoMock({
      obtenerLimite: vi.fn().mockResolvedValue(2),
      listarPorCooperativa: vi.fn().mockResolvedValue([
        { id: 1, cooperativaId: 7, frecuenciaId: 10, estado: true, createdAt: '' },
      ]),
    })
    const { cargarEstado, alternarDestacada, esDestacada, cupoUsado } = usePublicidades(repo as any)

    await cargarEstado(7)
    const resultado = await alternarDestacada(7, 10)

    expect(resultado).toEqual({ ok: true, destacada: false })
    expect(repo.desactivar).toHaveBeenCalledWith(7, 10)
    expect(esDestacada(10)).toBe(false)
    expect(cupoUsado.value).toBe(0)
  })

  it('activa una frecuencia cuando hay cupo disponible', async () => {
    const repo = crearRepoMock({
      obtenerLimite: vi.fn().mockResolvedValue(2),
      listarPorCooperativa: vi.fn().mockResolvedValue([]),
    })
    const { cargarEstado, alternarDestacada, esDestacada, cupoUsado } = usePublicidades(repo as any)

    await cargarEstado(7)
    const resultado = await alternarDestacada(7, 10)

    expect(resultado).toEqual({ ok: true, destacada: true })
    expect(repo.activar).toHaveBeenCalledWith(7, 10)
    expect(esDestacada(10)).toBe(true)
    expect(cupoUsado.value).toBe(1)
  })

  it('fija el límite y actualiza el estado local', async () => {
    const repo = crearRepoMock()
    const { fijarLimite, limite } = usePublicidades(repo as any)

    const ok = await fijarLimite(7, 5.9)

    expect(ok).toBe(true)
    expect(repo.actualizarLimite).toHaveBeenCalledWith(7, 5)
    expect(limite.value).toBe(5)
  })
})
