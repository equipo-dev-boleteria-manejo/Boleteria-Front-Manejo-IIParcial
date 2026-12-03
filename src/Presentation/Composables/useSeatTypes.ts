import { ref, computed } from 'vue';
import { ISeatTypeRepository } from '../../Domain/Repositories/ISeatTypeRepository';
import { SupabaseSeatTypeRepository } from '../../Infrastructure/Repositories/SupabaseSeatTypeRepository';
import { SeatTypeUseCases } from '../../Application/UseCases/SeatTypeUseCases';
import type {
  ActualizarTipoAsientoInputDTO,
  CrearTipoAsientoInputDTO,
  SeatTypeResponseDTO,
  ValidarAsignacionInputDTO,
} from '../../Application/Dtos/SeatTypeDTOs';

export function useSeatTypes(
  repository: ISeatTypeRepository = new SupabaseSeatTypeRepository()
) {
  const useCases = new SeatTypeUseCases(repository);

  const seatTypes = ref<SeatTypeResponseDTO[]>([]);
  const loading = ref<boolean>(false);
  const error = ref<string | null>(null);

  const tieneTiposAsiento = computed(() => seatTypes.value.length > 0);

  const cargarTiposAsiento = async (): Promise<void> => {
    loading.value = true;
    error.value = null;
    try {
      seatTypes.value = await useCases.obtenerTiposAsiento();
    } catch (e) {
      const err = e as Error;
      error.value = err.message || 'Error al cargar los tipos de asiento';
    } finally {
      loading.value = false;
    }
  };

  const calcularTarifa = async (
    precioBaseOrSeatTypeId: number | string,
    descuento: number = 0
  ): Promise<number> => {
    try {
      error.value = null;
      const input = typeof precioBaseOrSeatTypeId === 'number' && precioBaseOrSeatTypeId > 100
        ? { precioBase: precioBaseOrSeatTypeId, porcentajeDescuento: descuento }
        : { seatTypeId: precioBaseOrSeatTypeId, porcentajeDescuento: descuento };

      return await useCases.calcularTarifaAsiento(input);
    } catch (e) {
      const err = e as Error;
      error.value = err.message;
      return typeof precioBaseOrSeatTypeId === 'number' ? precioBaseOrSeatTypeId : 0;
    }
  };

  const validarAsignacion = (input: ValidarAsignacionInputDTO): boolean => {
    try {
      error.value = null;
      useCases.validarAsignacionAsiento(input);
      return true;
    } catch (e) {
      const err = e as Error;
      error.value = err.message;
      return false;
    }
  };

  /** Ejecuta una operación de catálogo manteniendo loading/error y refrescando la lista local. */
  async function ejecutarCambio<T>(
    accion: () => Promise<T>,
    mensaje: string,
    actualizarLista: (resultado: T) => void,
  ): Promise<T> {
    loading.value = true;
    error.value = null;
    try {
      const resultado = await accion();
      actualizarLista(resultado);
      return resultado;
    } catch (e) {
      error.value = (e as Error).message || mensaje;
      throw e;
    } finally {
      loading.value = false;
    }
  }

  const crearTipoAsiento = (datos: CrearTipoAsientoInputDTO): Promise<SeatTypeResponseDTO> =>
    ejecutarCambio(
      () => useCases.crearTipoAsiento(datos),
      'No se pudo crear el tipo de asiento',
      (creado) => {
        seatTypes.value = [...seatTypes.value, creado];
      },
    );

  const actualizarTipoAsiento = (
    id: number | string,
    cambios: ActualizarTipoAsientoInputDTO,
  ): Promise<SeatTypeResponseDTO> =>
    ejecutarCambio(
      () => useCases.actualizarTipoAsiento(id, cambios),
      'No se pudo actualizar el tipo de asiento',
      (actualizado) => {
        seatTypes.value = seatTypes.value.map((tipo) =>
          String(tipo.id) === String(id) ? actualizado : tipo,
        );
      },
    );

  const eliminarTipoAsiento = (id: number | string): Promise<void> =>
    ejecutarCambio(
      () => useCases.eliminarTipoAsiento(id),
      'No se pudo eliminar el tipo de asiento',
      () => {
        seatTypes.value = seatTypes.value.filter((tipo) => String(tipo.id) !== String(id));
      },
    );

  return {
    seatTypes,
    loading,
    error,
    tieneTiposAsiento,
    cargarTiposAsiento,
    calcularTarifa,
    validarAsignacion,
    crearTipoAsiento,
    actualizarTipoAsiento,
    eliminarTipoAsiento,
  };
}