import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useRegistroCooperativa } from './useRegistroCooperativa'
import { RolUsuario } from '../../Domain/Constants/EstadosSistema'

const datosCooperativa = {
  nombre: 'Cooperativa Nueva',
  ruc: '1791234567001',
  telefono: '02 555 0101',
  direccion: 'Av. Amazonas',
  email: 'contacto@nueva.ec',
  colorPrimario: '#1e40af',
  colorSecundario: '#3b82f6',
}

const datosAdmin = {
  nombres: 'María Fernanda',
  apellidos: 'Gómez Silva',
  cedula: '1710034065',
  email: 'admin@nueva.ec',
  password: 'Demo1234!',
}

function crearStore() {
  return {
    obtenerCooperativa: vi.fn(() => undefined),
    crearCooperativa: vi.fn((datos: any) => ({
      ...datos,
      estado: 'Activa',
      createdAt: '2026-01-01T00:00:00.000Z',
      id: datos.id ?? 99,
    })),
  }
}

describe('useRegistroCooperativa', () => {
  it('crea la cooperativa remota y al administrador con su ID real y contraseña', async () => {
    const store = crearStore()
    const crearCooperativaRemota = vi.fn().mockResolvedValue(7)
    const remoto = { crearCooperativaRemota, error: ref('') }
    const ejecutar = vi.fn().mockResolvedValue({ id: 'auth-1' })

    const { registrarCooperativa } = useRegistroCooperativa(
      { ejecutar } as any,
      store as any,
      remoto as any,
    )

    const coop = await registrarCooperativa(datosCooperativa, datosAdmin)

    expect(crearCooperativaRemota).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Cooperativa Nueva', ruc: '1791234567001' }),
    )
    expect(store.crearCooperativa).toHaveBeenCalledWith(
      expect.objectContaining({ id: 7, ruc: '1791234567001' }),
    )
    expect(ejecutar).toHaveBeenCalledWith({
      email: 'admin@nueva.ec',
      cedula: '1710034065',
      nombres: 'María Fernanda',
      apellidos: 'Gómez Silva',
      rol: RolUsuario.ADMIN,
      password: 'Demo1234!',
      cooperativaId: 7,
    })
    expect(coop?.id).toBe(7)
  })

  it('no duplica la cooperativa si se reintenta después de fallar el alta del usuario', async () => {
    const store = crearStore()
    const crearCooperativaRemota = vi.fn().mockResolvedValue(7)
    const remoto = { crearCooperativaRemota, error: ref('') }
    const ejecutar = vi
      .fn()
      .mockRejectedValueOnce(new Error('El correo ya está registrado'))
      .mockResolvedValueOnce({ id: 'auth-1' })

    const { registrarCooperativa, error, cooperativaPendiente } = useRegistroCooperativa(
      { ejecutar } as any,
      store as any,
      remoto as any,
    )

    expect(await registrarCooperativa(datosCooperativa, datosAdmin)).toBeNull()
    expect(error.value).toBe('El correo ya está registrado')
    expect(cooperativaPendiente.value?.id).toBe(7)

    const reintentado = await registrarCooperativa(datosCooperativa, datosAdmin)

    expect(reintentado?.id).toBe(7)
    expect(crearCooperativaRemota).toHaveBeenCalledTimes(1)
    expect(store.crearCooperativa).toHaveBeenCalledTimes(1)
    expect(ejecutar).toHaveBeenCalledTimes(2)
    expect(cooperativaPendiente.value).toBeNull()
  })

  it('no crea nada localmente si Supabase rechaza la cooperativa', async () => {
    const store = crearStore()
    const crearCooperativaRemota = vi.fn().mockResolvedValue(null)
    const remoto = { crearCooperativaRemota, error: ref('Failed to fetch') }
    const ejecutar = vi.fn()

    const { registrarCooperativa, error } = useRegistroCooperativa(
      { ejecutar } as any,
      store as any,
      remoto as any,
    )

    expect(await registrarCooperativa(datosCooperativa, datosAdmin)).toBeNull()
    expect(error.value).toBe('Failed to fetch')
    expect(store.crearCooperativa).not.toHaveBeenCalled()
    expect(ejecutar).not.toHaveBeenCalled()
  })
})
