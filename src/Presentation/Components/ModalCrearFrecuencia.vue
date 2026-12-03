<template>
  <ModalBase
    :model-value="modelValue"
    :title="esEdicion ? 'Editar frecuencia' : 'Registrar nueva frecuencia'"
    max-width="2xl"
    :scrollable="!esEdicion"
    :close-on-click-outside="!loading"
    @update:model-value="emit('update:modelValue', $event)"
    @close="emit('close')"
  >
    <form id="form-frecuencia" class="space-y-3" novalidate @submit.prevent="enviar">
      <div
        v-if="error"
        role="alert"
        aria-live="assertive"
        class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700"
      >
        <span aria-hidden="true">⚠️</span>
        <span>{{ error }}</span>
      </div>

      <div
        v-if="catalogosCargando"
        role="status"
        class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-500"
      >
        Cargando provincias y cantones desde Supabase…
      </div>
      <div
        v-else-if="catalogosError"
        role="alert"
        class="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800"
      >
        ⚠️ {{ catalogosError }}
        <button type="button" class="ml-2 font-black underline" @click="recargarCatalogos">Reintentar</button>
      </div>
      <p
        v-else-if="catalogosListos && !ubicaciones.length"
        role="status"
        class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-500"
      >
        No hay provincias ni cantones registrados en el catálogo global.
      </p>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <!-- Cooperativa vinculada a la sesión (o a la frecuencia que se edita) -->
        <div
          v-if="cooperativaMostrada !== null"
          class="flex flex-col justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs sm:col-span-2 sm:flex-row sm:items-center"
        >
          <div class="flex items-center gap-2 font-semibold text-blue-900">
            <span>🏢 Cooperativa asignada:</span>
            <span class="font-bold text-blue-700">Cooperativa N.º {{ cooperativaMostrada }}</span>
          </div>
          <span
            class="self-start rounded-md border border-blue-200 bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-blue-600 sm:self-auto"
          >
            {{ esEdicion ? 'No modificable' : 'Vinculación automática por sesión' }}
          </span>
        </div>

        <InputBase
          v-else
          id="frecuencia-cooperativa"
          v-model="formulario.cooperativaId"
          label="ID de la cooperativa"
          type="number"
          min="1"
          step="1"
          required
          :disabled="loading"
          :error="erroresVisibles.cooperativaId"
          container-class="sm:col-span-2"
          helper-text="Tu usuario no está asociado a una cooperativa: indica a cuál pertenece la frecuencia."
        />

        <div class="space-y-1.5">
          <label
            for="frecuencia-grupo"
            class="block text-xs font-bold uppercase tracking-wider text-slate-600"
          >
            Grupo operativo <span class="text-red-500">*</span>
          </label>
          <select
            id="frecuencia-grupo"
            v-model.number="formulario.grupoId"
            required
            :disabled="loading"
            class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400"
            :class="erroresVisibles.grupoId ? 'border-red-300' : ''"
          >
            <option v-for="grupo in gruposDisponibles" :key="grupo.id" :value="grupo.id">
              {{ grupo.nombre }}
            </option>
          </select>
          <p v-if="erroresVisibles.grupoId" role="alert" class="text-[11px] font-semibold text-red-600">
            {{ erroresVisibles.grupoId }}
          </p>
          <p v-else class="text-[11px] text-slate-400">
            Cada frecuencia pertenece a un solo grupo operativo.
          </p>
        </div>

        <div class="space-y-1.5">
          <label for="frecuencia-origen" class="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Origen (Provincia - Cantón) <span class="text-red-500">*</span>
          </label>
          <ComboBoxUbicacion
            id="frecuencia-origen"
            v-model="formulario.ciudadOrigen"
            :opciones="opcionesOrigen"
            :disabled="loading"
            :error="erroresVisibles.ciudadOrigen"
            aria-label="Buscar ubicación de origen"
            placeholder="Escribe para buscar el origen (Tungurahua - Baños)"
          />
          <p v-if="erroresVisibles.ciudadOrigen" role="alert" class="text-[11px] font-semibold text-red-600">{{ erroresVisibles.ciudadOrigen }}</p>
          <p v-else class="text-[11px] text-slate-400">Un único combo: provincia y cantón juntos, sin códigos internos.</p>
        </div>

        <div class="space-y-1.5">
          <label for="frecuencia-destino" class="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Destino (Provincia - Cantón) <span class="text-red-500">*</span>
          </label>
          <ComboBoxUbicacion
            id="frecuencia-destino"
            v-model="formulario.ciudadDestino"
            :opciones="opcionesDestino"
            :disabled="loading"
            :error="erroresVisibles.ciudadDestino"
            aria-label="Buscar ubicación de destino"
            placeholder="Escribe para buscar el destino (Tungurahua - Baños)"
          />
          <p v-if="erroresVisibles.ciudadDestino" role="alert" class="text-[11px] font-semibold text-red-600">{{ erroresVisibles.ciudadDestino }}</p>
          <p v-else class="text-[11px] text-slate-400">Debe ser distinto del origen.</p>
        </div>

        <InputBase
          id="frecuencia-hora"
          v-model="formulario.horaSalida"
          label="Hora de salida"
          type="time"
          required
          :disabled="loading"
          :error="erroresVisibles.horaSalida"
          helper-text="Hora aprobada de salida (formato de 24 horas)."
        />

        <InputBase
          id="frecuencia-codigo-ant"
          v-model="formulario.codigoAnt"
          label="Código ANT"
          placeholder="Opcional"
          :disabled="loading"
          :error="erroresVisibles.codigoAnt"
        />

        <InputBase
          id="frecuencia-resolucion-ant"
          v-model="formulario.resolucionAnt"
          label="Resolución / ANT"
          placeholder="N.º de resolución ANT"
          required
          :disabled="loading"
          :error="erroresVisibles.resolucionAnt"
          helper-text="Obligatoria para operar la frecuencia."
        />

        <InputBase
          id="frecuencia-tarifa-base"
          v-model="formulario.tarifaBase"
          label="Costo base del pasaje"
          type="number"
          min="0"
          step="0.01"
          required
          :disabled="loading"
          :error="erroresVisibles.tarifaBase"
          helper-text="Los recargos de asiento se calculan sobre este valor."
        />

        <fieldset class="space-y-2 sm:col-span-2">
          <legend class="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Días de operación <span class="text-red-500" aria-hidden="true">*</span>
          </legend>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label
              v-for="opcion in OPCIONES_DIAS"
              :key="opcion.valor"
              class="inline-flex cursor-pointer items-center gap-2 rounded-xl border bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
              :class="erroresVisibles.diasOperacion ? 'border-red-300' : 'border-slate-300'"
            >
              <input
                v-model="formulario.diasOperacion"
                type="checkbox"
                :value="opcion.valor"
                :disabled="loading"
                class="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
              />
              {{ opcion.etiqueta }}
            </label>
          </div>
          <p v-if="erroresVisibles.diasOperacion" role="alert" class="text-[11px] font-semibold text-red-600">
            {{ erroresVisibles.diasOperacion }}
          </p>
          <p v-else class="text-[11px] text-slate-400">Días de la semana en los que opera la frecuencia.</p>
        </fieldset>

        <div class="space-y-1 sm:col-span-2">
          <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
            <input
              v-model="formulario.esDirecto"
              type="checkbox"
              :disabled="loading"
              class="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
            />
            Servicio directo
          </label>
          <p v-if="mensajeDirecto" role="status" class="text-[11px] font-semibold text-amber-600">
            ⚠️ {{ mensajeDirecto }}
          </p>
          <p v-else class="text-[11px] text-slate-400">
            Una frecuencia directa no lleva paradas intermedias y nace activa. Si la desmarcas,
            nacerá inactiva y se activará automáticamente al configurar sus paradas en orden.
          </p>
        </div>

        <fieldset v-if="!formulario.esDirecto" class="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
          <legend class="px-1 text-xs font-black uppercase tracking-wider text-slate-600">
            Paradas intermedias
          </legend>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
            <label class="block">
              <span class="mb-1 block text-[10px] font-bold uppercase text-slate-500">Nombre</span>
              <ComboBoxUbicacion
                v-model="nuevaParada.ciudad"
                :opciones="ubicaciones"
                :disabled="loading"
                id="frecuencia-parada"
                aria-label="Buscar ubicación de la parada intermedia"
                placeholder="Busca una parada (Tungurahua - Baños)"
              />
            </label>
            <label class="block">
              <span class="mb-1 block text-[10px] font-bold uppercase text-slate-500">Orden</span>
              <input v-model.number="nuevaParada.orden" type="number" min="1" class="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs" :disabled="loading" />
            </label>
            <label class="block">
              <span class="mb-1 block text-[10px] font-bold uppercase text-slate-500">Minutos desde origen</span>
              <input v-model.number="nuevaParada.minutosDesdeOrigen" type="number" min="0" class="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs" :disabled="loading" />
              <span class="mt-1 block text-[10px] text-slate-400">Sugerido: {{ minutosSugeridos }} min · editable</span>
            </label>
            <button type="button" class="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700" :disabled="loading" @click="agregarParada">
              + Agregar
            </button>
          </div>
          <label class="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-600">
            <input v-model="nuevaParada.permiteVenta" type="checkbox" class="h-3.5 w-3.5 rounded border-slate-300" :disabled="loading" />
            Permitir venta de boletos en esta parada
          </label>

          <p v-if="erroresVisibles.paradas" role="alert" class="text-[11px] font-semibold text-red-600">{{ erroresVisibles.paradas }}</p>

          <ul v-if="formulario.paradas.length" class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            <li v-for="(parada, indice) in formulario.paradas" :key="`${parada.orden}-${indice}`" class="flex items-center justify-between gap-2 px-3 py-2 text-xs">
              <span class="truncate font-bold text-slate-700">{{ parada.ciudad }}</span>
              <span class="shrink-0 text-[11px] text-slate-500">Orden {{ parada.orden }} · {{ parada.minutosDesdeOrigen }} min</span>
              <button type="button" class="shrink-0 font-bold text-red-500 hover:text-red-700" :disabled="loading" @click="quitarParada(indice)">✕</button>
            </li>
          </ul>
          <p v-else class="text-[11px] text-slate-400">Aún no hay paradas. Agrégalas con el formulario anterior.</p>
        </fieldset>
      </div>
    </form>

    <template #footer>
      <ButtonBase variant="secondary" :disabled="loading" @click="emit('update:modelValue', false)">
        Cancelar
      </ButtonBase>
      <ButtonBase type="submit" form="form-frecuencia" :loading="loading" :disabled="hayErroresVisibles">
        {{ esEdicion ? 'Guardar cambios' : 'Registrar frecuencia' }}
      </ButtonBase>
    </template>
  </ModalBase>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, reactive, watch } from 'vue'
import ModalBase from './ModalBase.vue'
import ComboBoxUbicacion from './ComboBoxUbicacion.vue'
import InputBase from './InputBase.vue'
import ButtonBase from './ButtonBase.vue'
import type { ActualizarFrecuenciaDto, CrearFrecuenciaDto } from '../../Application/Dtos/CrearFrecuenciaDto'
import { PROVINCIAS_ECUADOR, etiquetaUbicacion } from '../../Domain/Data/ecuador'
import {
  OPCIONES_DIAS,
  minutosSugeridosParada,
  type DatosEdicionFrecuencia,
} from '../Composables/presentacionFrecuencias'
import { useFrecuenciaFormValidation } from '../Composables/useFrecuenciaFormValidation'
import { useCatalogosGlobales } from '../Composables/useCatalogosGlobales'
import { useOperacionStore } from '../Store/operacionStore'

interface Props {
  modelValue: boolean
  loading?: boolean
  error?: string | null
  /** Cooperativa del usuario autenticado; si no existe, se pide en el formulario. */
  cooperativaId?: number | null
  /** Si se indica, el modal funciona en modo edición con estos datos precargados. */
  frecuencia?: DatosEdicionFrecuencia | null
  /** Código autonumérico para nueva frecuencia */
  siguienteCodigo?: string
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: null,
  cooperativaId: null,
  frecuencia: null,
  siguienteCodigo: 'FR-001',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'close'): void
  (e: 'submit', dto: CrearFrecuenciaDto): void
  (e: 'guardar', cambios: ActualizarFrecuenciaDto): void
  (e: 'sinCambios'): void
}>()

const esEdicion = computed(() => props.frecuencia !== null)
const cooperativaMostrada = computed<number | null>(
  () => props.frecuencia?.cooperativaId ?? props.cooperativaId ?? null,
)

// Catálogos operativos disponibles. Solo se consulta el store si la app instaló
// Pinia; en pruebas aisladas se usan valores de respaldo sin warnings de inyección.
const piniaEnApp = Boolean(getCurrentInstance()?.appContext.config.globalProperties.$pinia)
const operacion = piniaEnApp ? useOperacionStore() : null
const catalogos = piniaEnApp ? useCatalogosGlobales() : null
const catalogosCargando = computed(() => catalogos?.cargando.value ?? false)
const catalogosError = computed(() => catalogos?.error.value ?? '')
const catalogosListos = computed(() => catalogos?.cargado.value ?? false)

async function recargarCatalogos(): Promise<void> {
  await catalogos?.cargarCatalogos()
}

onMounted(() => {
  void recargarCatalogos()
})

const GRUPOS_RESPALDO = [{ id: 1, nombre: 'Grupo general' }]
const gruposDisponibles = computed(() => {
  if (!operacion) return GRUPOS_RESPALDO
  const propios = operacion.gruposDe(cooperativaMostrada.value ?? 1)
  const lista = propios.length ? propios : operacion.grupos
  return lista.length ? lista : GRUPOS_RESPALDO
})

const ubicaciones = computed(() => {
  const ordenar = (lista: string[]) => [...lista].sort((a, b) => a.localeCompare(b, 'es'))
  if (operacion && (!catalogos || catalogosListos.value)) {
    const provinciasPorId = new Map(operacion.provincias.map((provincia) => [provincia.id, provincia]))
    return ordenar(
      operacion.cantones
        .filter(
          (canton) =>
            canton.estado === 'Activo' && provinciasPorId.get(canton.provinciaId)?.estado === 'Activo',
        )
        .map((canton) =>
          etiquetaUbicacion(provinciasPorId.get(canton.provinciaId)?.nombre, canton.nombre),
        ),
    )
  }
  return ordenar(
    PROVINCIAS_ECUADOR.flatMap((provincia) =>
      provincia.cantones.map((canton) => etiquetaUbicacion(provincia.nombre, canton)),
    ),
  )
})

const { formulario, erroresVisibles, hayErroresVisibles, hayCambios, mensajeDirecto, validarTodo, iniciar, aDto, aCambios } =
  useFrecuenciaFormValidation(() => cooperativaMostrada.value === null)

const nuevaParada = reactive({
  ciudad: '',
  orden: 1,
  minutosDesdeOrigen: 0,
  permiteVenta: true,
})

// El campo nace con un valor sugerido, pero el usuario puede sobrescribirlo.
const minutosSugeridos = computed(() => minutosSugeridosParada(formulario.paradas))
watch(minutosSugeridos, (valor, anterior) => {
  if (nuevaParada.minutosDesdeOrigen === anterior) nuevaParada.minutosDesdeOrigen = valor
})

/** Incluye el valor precargado cuando viene de una frecuencia antigua. */
function opcionesConValorActual(valor: string): string[] {
  return valor && !ubicaciones.value.includes(valor) ? [valor, ...ubicaciones.value] : ubicaciones.value
}

const opcionesOrigen = computed(() => opcionesConValorActual(formulario.ciudadOrigen))
const opcionesDestino = computed(() => opcionesConValorActual(formulario.ciudadDestino))

function agregarParada(): void {
  const ciudad = nuevaParada.ciudad.trim()
  if (!ciudad) return
  formulario.paradas.push({
    ciudad,
    orden: Number(nuevaParada.orden) || formulario.paradas.length + 1,
    minutosDesdeOrigen: Number(nuevaParada.minutosDesdeOrigen) || 0,
    permiteVenta: nuevaParada.permiteVenta,
  })
  nuevaParada.ciudad = ''
  nuevaParada.orden = formulario.paradas.length + 1
  nuevaParada.minutosDesdeOrigen = minutosSugeridos.value
}

function quitarParada(indice: number): void {
  formulario.paradas.splice(indice, 1)
}

// Cada vez que el modal se abre, el formulario arranca limpio con código autogenerado (crear) o precargado (editar).
watch(
  () => [props.modelValue, props.frecuencia, props.siguienteCodigo] as const,
  ([abierto, frecuencia, siguienteCodigo]) => {
    if (abierto) {
      if (frecuencia) {
        iniciar(frecuencia, true)
      } else {
        iniciar(
          {
            identificadorFrecuencia: siguienteCodigo || 'FR-001',
            grupoId: gruposDisponibles.value[0]?.id ?? GRUPOS_RESPALDO[0].id,
            tarifaBase: '0.00',
          },
          false,
        )
      }
      nuevaParada.ciudad = ''
      nuevaParada.orden = formulario.paradas.length + 1
      nuevaParada.minutosDesdeOrigen = minutosSugeridos.value
    }
  },
  { immediate: true },
)

function enviar() {
  if (!validarTodo()) return

  if (esEdicion.value) {
    if (hayCambios.value) emit('guardar', aCambios())
    else emit('sinCambios')
    return
  }
  emit('submit', aDto(cooperativaMostrada.value ?? Number(formulario.cooperativaId)))
}
</script>
