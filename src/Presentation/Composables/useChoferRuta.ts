/**
 * useChoferRuta.ts - Composable Reactivo para la Operación del Chofer
 *
 * Arquitectura:
 * - Capa de Presentación Desacoplada (Headless).
 * - Reactividad pura (refs, computeds, loading, error, success, historial).
 * - Cero lógica de negocio directa: orquesta GestionarViajeRuta y ValidarBoletoRuta.
 * - Soporta inyección de dependencias (DIP).
 */

import { ref, computed } from 'vue';
import type { Ruta } from '../../Domain/Entities/Ruta';
import { EstadoRuta } from '../../Domain/Constants/EstadosSistema';
import type { IRutaRepository } from '../../Domain/Repositories/IRutaRepository';
import type { IAbordajeBoletosRepository } from '../../Domain/Repositories/IAbordajeBoletosRepository';
import type { IBusRepository } from '../../Domain/Repositories/IBusRepository';
import {
  GestionarViajeRuta,
  gestionarViajeRutaUseCase as defaultGestionarViaje,
} from '../../Application/UseCases/GestionarViajeRuta';
import {
  ValidarBoletoRuta,
  validarBoletoRutaUseCase as defaultValidarBoleto,
  type VerificadorHojaBoleto,
} from '../../Application/UseCases/ValidarBoletoRuta';
import { SupabaseRutaRepository } from '../../Infrastructure/Repositories/SupabaseRutaRepository';
import { SupabaseBoletosRepository } from '../../Infrastructure/Repositories/SupabaseBoletosRepository';
import { SupabaseBusRepository } from '../../Infrastructure/Repositories/SupabaseBusRepository';
import { mensajeErrorParaUsuario } from '../Utils/errorMessage';
import { fechaLocalISO } from '../../utils/fechaLocal';

export interface ValidacionHistorialItem {
  codigo: string;
  hora: string;
  resultado: string;
}

export interface ResultadoOperacionChofer {
  ok: boolean;
  mensaje: string;
}

export function useChoferRuta(
  rutaRepo: IRutaRepository = new SupabaseRutaRepository(),
  boletosRepo?: IAbordajeBoletosRepository,
  busRepo?: IBusRepository,
  gestionarViajeUseCase?: GestionarViajeRuta,
  validarBoletoUseCase?: ValidarBoletoRuta,
  verificadorHoja?: VerificadorHojaBoleto,
) {
  const repositorioBuses = busRepo || new SupabaseBusRepository();
  const viajeUseCase = gestionarViajeUseCase || new GestionarViajeRuta(rutaRepo);
  const boletoUseCase =
    validarBoletoUseCase ||
    (boletosRepo || verificadorHoja
      ? new ValidarBoletoRuta(
          boletosRepo ?? new SupabaseBoletosRepository(),
          verificadorHoja,
        )
      : defaultValidarBoleto);

  const rutaActual = ref<Ruta | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const success = ref<string | null>(null);
  const resultado = ref<string | null>(null);
  const pasajeros = ref<unknown[]>([]);
  const historial = ref<ValidacionHistorialItem[]>([]);

  const rutaProgramada = computed(
    () => rutaActual.value?.estado === EstadoRuta.PROGRAMADA
  );

  const rutaEnCurso = computed(
    () => rutaActual.value?.estado === EstadoRuta.EN_CURSO
  );

  const rutaCompletada = computed(
    () => rutaActual.value?.estado === EstadoRuta.FINALIZADA
  );

  const rutaCancelada = computed(
    () => rutaActual.value?.estado === EstadoRuta.CANCELADA
  );

  const minutosDesdeSalida = computed(() => {
    if (!rutaActual.value?.horaSalida) return 0;
    const [h, m] = rutaActual.value.horaSalida.split(':').map(Number);
    const ahora = new Date();
    const minutosSalida = (h || 0) * 60 + (m || 0);
    const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
    return Math.max(0, minutosAhora - minutosSalida);
  });

  const requiereObservacionPorTiempo = computed(() => {
    const tiempoEsperado = rutaActual.value?.tiempoViajeMinutos;
    return tiempoEsperado !== undefined && minutosDesdeSalida.value > tiempoEsperado + 30;
  });

  async function cargarRutaChofer(
    choferId: string,
    fecha?: string
  ): Promise<Ruta | null> {
    loading.value = true;
    error.value = null;

    try {
      // Fecha local: toISOString() devolvería la de UTC, que en Ecuador ya es mañana después de las 19:00.
      const fechaConsulta = fecha || fechaLocalISO();
      const rutas = await rutaRepo.obtenerPorChoferYFecha(choferId, fechaConsulta);

      // Priorizar ruta en curso, luego programada
      const activa =
        rutas.find((r) => r.estado === EstadoRuta.EN_CURSO) ||
        rutas.find((r) => r.estado === EstadoRuta.PROGRAMADA) ||
        (rutas.length > 0 ? (rutas[0] ?? null) : null);

      rutaActual.value = activa;
      return activa;
    } catch (err: unknown) {
      error.value = mensajeErrorParaUsuario(err, 'Error al cargar ruta asignada al chofer.');
      throw err;
    } finally {
      loading.value = false;
    }
  }

  /**
   * El ayudante no está asignado por choferId: consulta la ruta activa de su
   * cooperativa por fecha para poder apoyar el control de abordaje.
   */
  async function cargarRutaOperativa(
    cooperativaId: number,
    fecha?: string,
  ): Promise<Ruta | null> {
    loading.value = true;
    error.value = null;

    try {
      const fechaConsulta = fecha || fechaLocalISO();
      const [rutas, buses] = await Promise.all([
        rutaRepo.obtenerTodas({ fecha: fechaConsulta }),
        repositorioBuses.obtenerPorCooperativa(cooperativaId),
      ]);

      const idsBuses = new Set(
        buses
          .map((bus) => bus.id)
          .filter((id): id is number => typeof id === 'number' && id > 0),
      );
      const propias = rutas.filter(
        (ruta) => typeof ruta.busId === 'number' && idsBuses.has(ruta.busId),
      );

      // Priorizar ruta en curso, luego programada (igual que el chofer).
      const activa =
        propias.find((r) => r.estado === EstadoRuta.EN_CURSO) ||
        propias.find((r) => r.estado === EstadoRuta.PROGRAMADA) ||
        (propias[0] ?? null);

      rutaActual.value = activa;
      return activa;
    } catch (err: unknown) {
      error.value = mensajeErrorParaUsuario(err, 'Error al cargar la ruta operativa de la cooperativa.');
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function iniciarViaje(): Promise<ResultadoOperacionChofer> {
    loading.value = true;
    error.value = null;
    success.value = null;

    try {
      if (!rutaActual.value || !rutaActual.value.id) {
        throw new Error('No hay una ruta asignada para iniciar.');
      }

      const actualizada = await viajeUseCase.iniciarViaje(rutaActual.value.id);
      rutaActual.value = actualizada;
      success.value = 'Viaje iniciado correctamente.';
      resultado.value = success.value;

      return { ok: true, mensaje: success.value };
    } catch (err: unknown) {
      error.value = mensajeErrorParaUsuario(err, 'Error al iniciar viaje.');
      resultado.value = error.value;
      return { ok: false, mensaje: error.value };
    } finally {
      loading.value = false;
    }
  }

  async function finalizarViaje(
    observacion?: string
  ): Promise<ResultadoOperacionChofer> {
    loading.value = true;
    error.value = null;
    success.value = null;

    try {
      if (!rutaActual.value || !rutaActual.value.id) {
        throw new Error('No hay una ruta asignada para finalizar.');
      }

      const actualizada = await viajeUseCase.finalizarViaje(
        rutaActual.value.id,
        observacion
      );
      rutaActual.value = actualizada;
      success.value = 'Viaje finalizado correctamente.';
      resultado.value = success.value;

      return { ok: true, mensaje: success.value };
    } catch (err: unknown) {
      error.value = mensajeErrorParaUsuario(err, 'Error al finalizar viaje.');
      resultado.value = error.value;
      return { ok: false, mensaje: error.value };
    } finally {
      loading.value = false;
    }
  }

  async function marcarEmergencia(
    observacion: string
  ): Promise<ResultadoOperacionChofer> {
    loading.value = true;
    error.value = null;
    success.value = null;

    try {
      if (!rutaActual.value || !rutaActual.value.id) {
        throw new Error('No hay una ruta activa para registrar emergencia.');
      }

      const actualizada = await viajeUseCase.registrarEmergencia(
        rutaActual.value.id,
        observacion
      );
      rutaActual.value = actualizada;
      success.value = 'Emergencia registrada correctamente.';
      resultado.value = success.value;

      return { ok: true, mensaje: success.value };
    } catch (err: unknown) {
      error.value = mensajeErrorParaUsuario(err, 'Error al registrar emergencia.');
      resultado.value = error.value;
      return { ok: false, mensaje: error.value };
    } finally {
      loading.value = false;
    }
  }

  async function validarQrBoleto(codigo: string): Promise<ResultadoOperacionChofer> {
    loading.value = true;
    error.value = null;
    success.value = null;

    const codigoLimpio = codigo ? codigo.trim() : '';

    try {
      const res = await boletoUseCase.ejecutar({
        ruta: rutaActual.value,
        codigo: codigoLimpio,
      });

      const ahora = new Date();
      const horaStr = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;

      historial.value.unshift({
        codigo: codigoLimpio,
        hora: horaStr,
        resultado: 'Validado',
      });

      success.value = res.mensaje || 'Boleto validado correctamente.';
      resultado.value = success.value;

      return { ok: true, mensaje: success.value };
    } catch (err: unknown) {
      error.value = mensajeErrorParaUsuario(err, 'Error al validar boleto.');
      resultado.value = error.value;

      if (codigoLimpio) {
        const ahora = new Date();
        const horaStr = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
        historial.value.unshift({
          codigo: codigoLimpio,
          hora: horaStr,
          resultado: error.value,
        });
      }

      return { ok: false, mensaje: error.value };
    } finally {
      loading.value = false;
    }
  }

  function limpiar(): void {
    rutaActual.value = null;
    loading.value = false;
    error.value = null;
    success.value = null;
    resultado.value = null;
    pasajeros.value = [];
    historial.value = [];
  }

  return {
    rutaActual,
    pasajeros,
    historial,
    loading,
    error,
    success,
    resultado,
    rutaProgramada,
    rutaEnCurso,
    rutaCompletada,
    rutaCancelada,
    minutosDesdeSalida,
    requiereObservacionPorTiempo,
    cargarRutaChofer,
    cargarRutaOperativa,
    iniciarViaje,
    finalizarViaje,
    marcarEmergencia,
    validarQrBoleto,
    limpiar,
  };
}
