import { describe, expect, it, vi } from 'vitest';
import { SeatType } from '../../Domain/Entities/SeatType';
import { ObtenerMapaAsientos } from './ObtenerMapaAsientos';
import type { IAsientoRepository } from '../../Domain/Repositories/IAsientoRepository';
import type { IBoletosRepository } from '../../Domain/Repositories/IBoletosRepository';
import type { ISeatTypeRepository } from '../../Domain/Repositories/ISeatTypeRepository';

function crearCaso(tipos: SeatType[]) {
  const asientoRepo = {
    asegurarAsientosDeBus: vi.fn().mockResolvedValue([]),
  } as unknown as IAsientoRepository;
  const boletosRepo = {
    obtenerAsientosOcupadosPorRuta: vi.fn().mockResolvedValue([7]),
  } as unknown as IBoletosRepository;
  const seatTypeRepo = {
    obtenerActivos: vi.fn().mockResolvedValue(tipos),
  } as unknown as ISeatTypeRepository;

  return new ObtenerMapaAsientos(asientoRepo, boletosRepo, seatTypeRepo);
}

describe('ObtenerMapaAsientos (recargos reales)', () => {
  it('aplica el recargo porcentual sobre la tarifa base de la ruta', async () => {
    const normal = new SeatType('Normal', '#3498db', 10, undefined, true, 0, true);
    const vip = new SeatType('VIP', '#e74c3c', 15, undefined, true, 30);
    const caso = crearCaso([normal, vip]);

    const resultado = await caso.ejecutar({
      rutaId: 10,
      busId: 20,
      totalAsientos: 4,
      tarifaBase: 4,
    });

    expect(resultado.preciosPorTipo).toEqual({ Normal: 4, VIP: 5.2 });
    expect(resultado.tarifaBase).toBe(4);
    expect(resultado.ocupados).toEqual([7]);
  });

  it('sin tarifa de ruta mantiene el precio base y no excluye tipos bloqueados', async () => {
    const normal = new SeatType('Normal', '#3498db', 10, undefined, true, 0, true);
    const vip = new SeatType('VIP', '#e74c3c', 15, undefined, true, 30);
    const caso = crearCaso([normal, vip]);

    const resultado = await caso.ejecutar({
      rutaId: 10,
      busId: 20,
      totalAsientos: 4,
    });

    expect(resultado.preciosPorTipo).toEqual({ Normal: 10, VIP: 15 });
    expect(resultado.tarifaBase).toBe(10);
  });
});
