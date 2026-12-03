/**
 * useFrecuenciaFormValidation.ts - Formulario de frecuencia (crear / editar) con validación en tiempo real
 *
 * Headless: el componente solo enlaza `formulario` con los inputs y pinta `erroresVisibles`.
 * Sirve para ambos modos: en edición se precarga con `reiniciar(datos)`.
 */
import { computed, reactive, ref } from 'vue';
import type {
  ActualizarFrecuenciaDto,
  CrearFrecuenciaDto,
  ParadaIntermediaDto,
} from '../../Application/Dtos/CrearFrecuenciaDto';
import type { DiaOperacion } from '../../Domain/Entities/Frecuencia';
import { etiquetaUbicacion } from '../../Domain/Data/ecuador';
import { OPCIONES_DIAS, type DatosEdicionFrecuencia } from './presentacionFrecuencias';
import { useValidacionEnTiempoReal } from './useValidacionEnTiempoReal';
import {
  MAX_CODIGO_ANT,
  validarCooperativa,
  validarDestino,
  validarDias,
  avisoDirecto,
  validarHora,
  validarIdentificador,
  validarOrigen,
  validarTextoOpcional,
  validarResolucionAnt,
  validarParadas,
  cantonDeUbicacion,
  provinciaDeUbicacion,
  validarGrupoOperativo,
  validarTarifaBase,
} from './validacionFrecuencia';

export interface FormularioFrecuencia {
  cooperativaId: string;
  ciudadOrigen: string;
  ciudadDestino: string;
  horaSalida: string;
  identificadorFrecuencia: string;
  codigoAnt: string;
  resolucionAnt: string;
  esDirecto: boolean;
  paradas: ParadaIntermediaDto[];
  diasOperacion: DiaOperacion[];
  grupoId: number | null;
  tarifaBase: string;
}

/** Datos con los que se precarga el formulario al editar. */
export type DatosFrecuenciaEditable = Partial<DatosEdicionFrecuencia>;

export const todosLosDias = (): DiaOperacion[] => OPCIONES_DIAS.map((opcion) => opcion.valor) as DiaOperacion[];

export const formularioFrecuenciaInicial = (): FormularioFrecuencia => ({
  cooperativaId: '',
  ciudadOrigen: '',
  ciudadDestino: '',
  horaSalida: '',
  identificadorFrecuencia: '',
  codigoAnt: '',
  resolucionAnt: '',
  esDirecto: true,
  paradas: [],
  diasOperacion: todosLosDias(),
  grupoId: 1,
  tarifaBase: '0.00',
});

/**
 * @param requiereCooperativa si es true, el campo cooperativa es obligatorio
 *        (solo cuando la sesión no trae una cooperativa asignada).
 */
export function useFrecuenciaFormValidation(requiereCooperativa: () => boolean = () => false) {
  const formulario = reactive<FormularioFrecuencia>(formularioFrecuenciaInicial());
  /** Paradas que ya tiene la frecuencia que se edita (0 al registrar una nueva). */
  const paradasExistentes = ref(0);
  /** Huella de los datos precargados al editar; null cuando se registra una frecuencia nueva. */
  const huellaOriginal = ref<string | null>(null);
  /** Valores de los campos operativos al precargar, para no enviarlos si no cambiaron. */
  const valoresOperativosIniciales = ref<{
    grupoId: number | null;
    tarifaBase: number;
    provinciaOrigen: string;
    cantonOrigen: string;
    provinciaDestino: string;
    cantonDestino: string;
  } | null>(null);

  const { errores, erroresVisibles, esValido, hayErroresVisibles, intentoEnvio, validarTodo, reiniciar } =
    useValidacionEnTiempoReal(
    formulario,
    () => ({
      cooperativaId: requiereCooperativa() ? validarCooperativa(formulario.cooperativaId) : '',
      ciudadOrigen: validarOrigen(formulario.ciudadOrigen),
      ciudadDestino: validarDestino(formulario.ciudadDestino, formulario.ciudadOrigen),
      horaSalida: validarHora(formulario.horaSalida),
      identificadorFrecuencia: validarIdentificador(formulario.identificadorFrecuencia),
      codigoAnt: validarTextoOpcional(formulario.codigoAnt, 'El código ANT', MAX_CODIGO_ANT),
      resolucionAnt: validarResolucionAnt(formulario.resolucionAnt),
      esDirecto: '',
      paradas: formulario.esDirecto
        ? ''
        : validarParadas(formulario.paradas, formulario.ciudadOrigen, formulario.ciudadDestino),
      diasOperacion: validarDias(formulario.diasOperacion),
      grupoId: validarGrupoOperativo(formulario.grupoId),
      tarifaBase: validarTarifaBase(formulario.tarifaBase),
    }),
  );

  /** Deja el formulario limpio (crear) o precargado (editar), sin mostrar errores. */
  function iniciar(datos?: DatosFrecuenciaEditable, esModoEdicion?: boolean): void {
    const {
      totalParadas = 0,
      paradas = [],
      provinciaOrigen,
      cantonOrigen,
      provinciaDestino,
      cantonDestino,
      tarifaBase,
      ...campos
    } = datos ?? {};
    const base = formularioFrecuenciaInicial();
    const origen =
      provinciaOrigen || cantonOrigen
        ? etiquetaUbicacion(provinciaOrigen, cantonOrigen ?? campos.ciudadOrigen)
        : (campos.ciudadOrigen ?? base.ciudadOrigen);
    const destino =
      provinciaDestino || cantonDestino
        ? etiquetaUbicacion(provinciaDestino, cantonDestino ?? campos.ciudadDestino)
        : (campos.ciudadDestino ?? base.ciudadDestino);
    paradasExistentes.value = totalParadas;
    reiniciar(() => {
      Object.assign(formulario, base, campos, {
        ciudadOrigen: origen,
        ciudadDestino: destino,
        cooperativaId: String(campos.cooperativaId ?? base.cooperativaId),
        diasOperacion: [...(campos.diasOperacion ?? base.diasOperacion)],
        paradas: paradas.map((parada) => ({ ...parada })),
        grupoId: campos.grupoId ?? base.grupoId,
        tarifaBase: tarifaBase === undefined ? base.tarifaBase : String(tarifaBase),
      });
    });
    const esEdicion = esModoEdicion ?? (datos !== undefined && Boolean(campos.ciudadOrigen || campos.horaSalida));
    if (esEdicion) {
      const inicial = aDto(0);
      valoresOperativosIniciales.value = {
        grupoId: inicial.grupoId ?? null,
        tarifaBase: inicial.tarifaBase ?? 0,
        provinciaOrigen: inicial.provinciaOrigen ?? '',
        cantonOrigen: inicial.cantonOrigen ?? '',
        provinciaDestino: inicial.provinciaDestino ?? '',
        cantonDestino: inicial.cantonDestino ?? '',
      };
    } else {
      valoresOperativosIniciales.value = null;
    }
    huellaOriginal.value = esEdicion ? huella() : null;
  }

  /** Representación comparable de lo editable (días en orden de semana, textos sin espacios sobrantes). */
  function huella(): string {
    const indice = (dia: DiaOperacion) => OPCIONES_DIAS.findIndex((opcion) => opcion.valor === dia);
    return JSON.stringify({
      ...aCambios(),
      diasOperacion: [...formulario.diasOperacion].sort((a, b) => indice(a) - indice(b)),
    });
  }

  /** Aviso informativo (no bloquea): guardar como directa elimina las paradas existentes. */
  const mensajeDirecto = computed(() => avisoDirecto(formulario.esDirecto, paradasExistentes.value));

  /** En edición: indica si el usuario modificó algo respecto a lo precargado. */
  const hayCambios = computed(() => huellaOriginal.value === null || huella() !== huellaOriginal.value);

  /** Valores normalizados (sin espacios sobrantes) listos para enviar. */
  function aDto(cooperativaId: number): CrearFrecuenciaDto {
    const cantonOrigen = cantonDeUbicacion(formulario.ciudadOrigen).trim();
    const cantonDestino = cantonDeUbicacion(formulario.ciudadDestino).trim();
    return {
      cooperativaId,
      ciudadOrigen: cantonOrigen,
      ciudadDestino: cantonDestino,
      horaSalida: formulario.horaSalida.trim(),
      identificadorFrecuencia: formulario.identificadorFrecuencia.trim(),
      esDirecto: formulario.esDirecto,
      paradas: formulario.esDirecto ? [] : formulario.paradas.map((parada) => ({ ...parada })),
      diasOperacion: [...formulario.diasOperacion],
      codigoAnt: formulario.codigoAnt.trim(),
      resolucionAnt: formulario.resolucionAnt.trim(),
      grupoId: formulario.grupoId,
      provinciaOrigen: provinciaDeUbicacion(formulario.ciudadOrigen),
      cantonOrigen,
      provinciaDestino: provinciaDeUbicacion(formulario.ciudadDestino),
      cantonDestino,
      tarifaBase: Number(formulario.tarifaBase) || 0,
    };
  }

  /** Solo los campos modificables de una frecuencia existente (identificador y cooperativa son inmutables). */
  function aCambios(): ActualizarFrecuenciaDto {
    const { cooperativaId: _cooperativa, identificadorFrecuencia: _identificador, ...cambios } = aDto(0);
    const inicial = valoresOperativosIniciales.value;
    if (inicial) {
      // Se omiten los campos operativos que no se tocaron: los datos antiguos no los tenían.
      if (cambios.grupoId === inicial.grupoId) delete cambios.grupoId;
      if (cambios.tarifaBase === inicial.tarifaBase) delete cambios.tarifaBase;
      if ((cambios.provinciaOrigen ?? '') === inicial.provinciaOrigen) delete cambios.provinciaOrigen;
      if ((cambios.cantonOrigen ?? '') === inicial.cantonOrigen) delete cambios.cantonOrigen;
      if ((cambios.provinciaDestino ?? '') === inicial.provinciaDestino) delete cambios.provinciaDestino;
      if ((cambios.cantonDestino ?? '') === inicial.cantonDestino) delete cambios.cantonDestino;
    }
    // La ubicación normalizada solo se envía cuando el usuario eligió el formato
    // "Provincia - Cantón"; los textos libres antiguos conservan solo ciudad.
    if (!provinciaDeUbicacion(formulario.ciudadOrigen)) {
      delete cambios.provinciaOrigen;
      delete cambios.cantonOrigen;
    }
    if (!provinciaDeUbicacion(formulario.ciudadDestino)) {
      delete cambios.provinciaDestino;
      delete cambios.cantonDestino;
    }
    return cambios;
  }

  return {
    formulario,
    errores,
    erroresVisibles,
    esValido,
    hayErroresVisibles,
    hayCambios,
    mensajeDirecto,
    intentoEnvio,
    validarTodo,
    iniciar,
    aDto,
    aCambios,
  };
}
