import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SupabasePublicidadesRepository } from './SupabasePublicidadesRepository'
import { supabase } from '../Api/supabaseClient'

vi.mock('../Api/supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}))

type Respuesta = { data?: any; error?: any; count?: number | null }

function crearBuilder(respuesta: Respuesta) {
  const builder: any = {}
  builder.select = vi.fn(() => builder)
  builder.eq = vi.fn(() => builder)
  builder.order = vi.fn(() => builder)
  builder.maybeSingle = vi.fn(async () => respuesta)
  builder.single = vi.fn(async () => respuesta)
  builder.insert = vi.fn(() => builder)
  builder.update = vi.fn(() => builder)
  builder.then = (resolve: any, reject: any) => Promise.resolve(respuesta).then(resolve, reject)
  return builder
}

describe('SupabasePublicidadesRepository', () => {
  let repository: SupabasePublicidadesRepository

  beforeEach(() => {
    vi.clearAllMocks()
    repository = new SupabasePublicidadesRepository()
  })

  it('obtiene el límite de publicidades de la cooperativa', async () => {
    const builder = crearBuilder({ data: { LimitePublicidades: 3 }, error: null })
    vi.mocked(supabase.from).mockReturnValue(builder as any)

    const limite = await repository.obtenerLimite(7)

    expect(supabase.from).toHaveBeenCalledWith('Cooperativas')
    expect(builder.select).toHaveBeenCalledWith('LimitePublicidades')
    expect(builder.eq).toHaveBeenCalledWith('Id', 7)
    expect(limite).toBe(3)
  })

  it('actualiza el límite con un entero no negativo', async () => {
    const builder = crearBuilder({ error: null })
    vi.mocked(supabase.from).mockReturnValue(builder as any)

    await repository.actualizarLimite(7, 4.8)

    expect(supabase.from).toHaveBeenCalledWith('Cooperativas')
    expect(builder.update).toHaveBeenCalledWith({ LimitePublicidades: 4 })
    expect(builder.eq).toHaveBeenCalledWith('Id', 7)
  })

  it('activa una publicidad existente actualizando su estado', async () => {
    const existente = crearBuilder({
      data: { Id: 10, CooperativaId: 7, FrecuenciaId: 5, Estado: false, CreatedAt: '2026-01-01T00:00:00Z' },
      error: null,
    })
    const actualizado = crearBuilder({
      data: { Id: 10, CooperativaId: 7, FrecuenciaId: 5, Estado: true, CreatedAt: '2026-01-01T00:00:00Z' },
      error: null,
    })

    vi.mocked(supabase.from)
      .mockReturnValueOnce(existente as any)
      .mockReturnValueOnce(actualizado as any)

    const resultado = await repository.activar(7, 5)

    expect(actualizado.update).toHaveBeenCalledWith({ Estado: true })
    expect(resultado).toEqual(
      expect.objectContaining({ id: 10, cooperativaId: 7, frecuenciaId: 5, estado: true }),
    )
  })

  it('desactiva una publicidad por cooperativa y frecuencia', async () => {
    const builder = crearBuilder({ error: null })
    vi.mocked(supabase.from).mockReturnValue(builder as any)

    await repository.desactivar(7, 5)

    expect(supabase.from).toHaveBeenCalledWith('PublicidadesFrecuencias')
    expect(builder.update).toHaveBeenCalledWith({ Estado: false })
    expect(builder.eq).toHaveBeenCalledWith('CooperativaId', 7)
    expect(builder.eq).toHaveBeenCalledWith('FrecuenciaId', 5)
  })

  it('lista destacadas de portada filtrando cooperativas o frecuencias inactivas', async () => {
    const builder = crearBuilder({
      data: [
        {
          Id: 1,
          CooperativaId: 7,
          FrecuenciaId: 5,
          Estado: true,
          CreatedAt: '2026-01-01T00:00:00Z',
          Frecuencias: {
            Id: 5,
            CiudadOrigen: 'Quito',
            CiudadDestino: 'Guayaquil',
            HoraSalida: '08:00:00',
            TarifaBase: 12.5,
            DiasOperacion: ['Lunes'],
            EsDirecto: true,
            Activa: true,
          },
          Cooperativas: { Id: 7, Nombre: 'Coop A', LogoUrl: '', Estado: 'Activa' },
        },
        {
          Id: 2,
          CooperativaId: 8,
          FrecuenciaId: 6,
          Estado: true,
          CreatedAt: '2026-01-02T00:00:00Z',
          Frecuencias: {
            Id: 6,
            CiudadOrigen: 'Cuenca',
            CiudadDestino: 'Loja',
            HoraSalida: '09:00:00',
            TarifaBase: 8,
            DiasOperacion: ['Martes'],
            EsDirecto: false,
            Activa: false,
          },
          Cooperativas: { Id: 8, Nombre: 'Coop B', LogoUrl: '', Estado: 'Activa' },
        },
      ],
      error: null,
    })
    vi.mocked(supabase.from).mockReturnValue(builder as any)

    const destacadas = await repository.listarDestacadasPortada()

    expect(destacadas).toHaveLength(1)
    expect(destacadas[0]).toEqual(
      expect.objectContaining({
        publicidadId: 1,
        cooperativaId: 7,
        frecuenciaId: 5,
        cooperativaNombre: 'Coop A',
        ciudadOrigen: 'Quito',
        ciudadDestino: 'Guayaquil',
        horaSalida: '08:00',
      }),
    )
  })
})
