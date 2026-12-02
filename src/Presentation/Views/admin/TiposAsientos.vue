<template>
  <div class="space-y-5 font-sans">
    <!-- Marca visual: tarifas por tipo de asiento -->
    <section class="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-6 top-4 text-[120px] leading-none opacity-10" aria-hidden="true">💺</div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">🎨</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Categorías de confort</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Tipos de Asiento</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Cada categoría aplica un recargo porcentual sobre la tarifa base de la frecuencia.
              El tipo <strong>Normal</strong> es la referencia tarifaria: siempre 0 % y no editable.
            </p>
          </div>
        </div>
        <button type="button" class="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black shadow-sm transition" :class="vista.boton" @click="abrirNuevo">
          <span aria-hidden="true">＋</span> Nuevo tipo
        </button>
      </div>
    </section>

    <CardBase title="Simulador de tarifas" subtitle="Calcula el precio final de cada tipo sobre una tarifa base de referencia.">
      <div class="flex flex-wrap items-end gap-4">
        <div class="w-48">
          <InputBase v-model="tarifaReferencia" id="tarifa-referencia" label="Tarifa base (USD)" type="number" min="0" step="0.01" />
        </div>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="tipo in tipos"
            :key="tipo.id"
            class="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold shadow-2xs"
            :style="{ borderColor: `${tipo.colorHex}55`, backgroundColor: `${tipo.colorHex}14`, color: tipo.colorHex }"
          >
            <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: tipo.colorHex }"></span>
            {{ tipo.nombre }}
            <span class="font-black">${{ precio(tipo).toFixed(2) }}</span>
            <span class="text-[10px] opacity-70">(+{{ tipo.recargoPorcentaje }} %)</span>
          </span>
        </div>
      </div>
    </CardBase>

    <section class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Listado de tipos de asiento">
      <article
        v-for="tipo in tipos"
        :key="tipo.id"
        class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
      >
        <div class="h-2" :style="{ backgroundColor: tipo.colorHex }"></div>
        <div class="p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 items-center justify-center rounded-2xl text-lg font-black text-white shadow-inner" :style="{ backgroundColor: tipo.colorHex }">💺</div>
              <div>
                <h3 class="text-sm font-black text-slate-900">{{ tipo.nombre }}</h3>
                <p class="text-[11px] text-slate-500">{{ tipo.descripcion }}</p>
              </div>
            </div>
            <span v-if="tipo.bloqueado" class="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-slate-500" title="Tipo obligatorio del sistema">🔒 Base</span>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2">
            <div class="rounded-xl bg-slate-50 px-3 py-2">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recargo</p>
              <p class="text-lg font-black text-slate-900">+{{ tipo.recargoPorcentaje }} %</p>
            </div>
            <div class="rounded-xl bg-slate-50 px-3 py-2">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Precio (base ${{ Number(tarifaReferencia || 0).toFixed(2) }})</p>
              <p class="text-lg font-black" :style="{ color: tipo.colorHex }">${{ precio(tipo).toFixed(2) }}</p>
            </div>
          </div>

          <div class="mt-4 space-y-2">
            <div class="flex items-center gap-2">
              <label class="w-20 text-[11px] font-bold text-slate-500">Color</label>
              <input
                :value="tipo.colorHex"
                type="color"
                :disabled="tipo.bloqueado"
                class="h-8 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                @change="cambiarColor(tipo, $event)"
              />
              <span class="font-mono text-[11px] text-slate-400">{{ tipo.colorHex }}</span>
            </div>
            <div class="flex items-center gap-2">
              <label class="w-20 text-[11px] font-bold text-slate-500">Recargo %</label>
              <input
                :value="tipo.recargoPorcentaje"
                type="number"
                min="0"
                max="200"
                step="1"
                :disabled="tipo.bloqueado"
                class="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-400"
                :class="vista.foco"
                @change="cambiarRecargo(tipo, $event)"
              />
              <span v-if="tipo.bloqueado" class="text-[10px] font-semibold text-slate-400">Tarifa base fija</span>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              class="rounded-lg border border-red-200 px-3 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="tipo.bloqueado"
              @click="eliminar(tipo)"
            >
              Eliminar
            </button>
          </div>
        </div>
      </article>
    </section>

    <ModalBase v-model="modalAbierto" title="Nuevo tipo de asiento" max-width="lg">
      <div class="space-y-3">
        <InputBase v-model="form.nombre" id="tipo-nombre" label="Nombre del tipo" required placeholder="Ej. Panorámico" />
        <InputBase v-model="form.descripcion" id="tipo-descripcion" label="Descripción" placeholder="Característica principal del asiento" />
        <div class="grid grid-cols-2 gap-3">
          <InputBase v-model="form.recargoPorcentaje" id="tipo-recargo" label="Recargo (%)" type="number" min="0" max="200" />
          <div class="space-y-1.5">
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600">Color</label>
            <input v-model="form.colorHex" type="color" class="h-10 w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-0.5" />
          </div>
        </div>
        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700">{{ error }}</div>
      </div>
      <template #footer>
        <button type="button" class="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100" @click="modalAbierto = false">Cancelar</button>
        <button type="button" class="rounded-xl px-4 py-2 text-xs font-black shadow-sm transition" :class="vista.boton" @click="crear">Crear tipo</button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import ModalBase from '../../Components/ModalBase.vue'
import { useCooperativaActual } from '../../Composables/useCooperativaActual'
import { useVistaTema } from '../../Composables/useVistaTema'
import { useFeedback } from '../../Composables/useFeedback'
import { obtenerMensajeError } from '../../Utils/configuracion'
import { useSeatTypes } from '../../Composables/useSeatTypes'
import type { TipoAsientoOperativo } from '../../../Domain/Entities/Operacion'

const vista = useVistaTema()
const { operacion } = useCooperativaActual()
const { showSuccess, showError, confirm } = useFeedback()
const {
  seatTypes,
  cargarTiposAsiento,
  crearTipoAsiento,
  actualizarTipoAsiento,
  eliminarTipoAsiento,
} = useSeatTypes()

/** El Id de Supabase no coincide con el Id local: se relaciona por nombre. */
const idsRemotos = new Map<string, number>()

const tipos = computed(() => operacion.tiposAsiento)
const tarifaReferencia = ref<number | string>(10)
const modalAbierto = ref(false)
const error = ref('')

const form = reactive({ nombre: '', descripcion: '', recargoPorcentaje: 10, colorHex: '#8b5cf6' })

function clave(nombre: string): string {
  return String(nombre ?? '').trim().toLowerCase()
}

function esNormal(nombre: string): boolean {
  return clave(nombre) === 'normal'
}

function colorValido(color?: string | null): color is string {
  return /^#[0-9a-f]{6}$/i.test(String(color ?? '').trim())
}

function recargoValido(valor: unknown): valor is number {
  const numero = Number(valor)
  return Number.isFinite(numero) && numero >= 0 && numero <= 200
}

function precio(tipo: TipoAsientoOperativo): number {
  const base = Number(tarifaReferencia.value) || 0
  return base * (1 + tipo.recargoPorcentaje / 100)
}

function registrarIdRemoto(nombre: string, id: number | string): void {
  const valor = Number(id)
  if (Number.isFinite(valor) && valor > 0) idsRemotos.set(clave(nombre), valor)
}

function idRemoto(tipo: TipoAsientoOperativo): number | null {
  return idsRemotos.get(clave(tipo.nombre)) ?? null
}

async function cargarTiposRemotos(): Promise<void> {
  await cargarTiposAsiento()
  idsRemotos.clear()

  seatTypes.value.forEach((tipo) => {
    const nombre = String(tipo.nombre ?? '').trim()
    if (!nombre) return
    registrarIdRemoto(nombre, tipo.id)

    const normal = esNormal(nombre)
    const cambios: Partial<TipoAsientoOperativo> = {
      ...(colorValido(tipo.colorHex) ? { colorHex: tipo.colorHex.trim().toUpperCase() } : {}),
      descripcion: tipo.descripcion ?? '',
      recargoPorcentaje: normal ? 0 : Math.max(0, Number(tipo.recargoPorcentaje ?? 0) || 0),
      bloqueado: normal || tipo.bloqueado === true,
      estado: tipo.estado !== false,
    }

    const local = operacion.tiposAsiento.find((t) => clave(t.nombre) === clave(nombre))
    if (local) {
      operacion.actualizarTipoAsiento(local.id, cambios)
      return
    }

    const creado = operacion.crearTipoAsiento({
      nombre,
      descripcion: String(cambios.descripcion ?? ''),
      recargoPorcentaje: Number(cambios.recargoPorcentaje ?? 0),
      colorHex: String(cambios.colorHex ?? '#8b5cf6'),
    })
    operacion.actualizarTipoAsiento(creado.id, {
      descripcion: cambios.descripcion,
      bloqueado: cambios.bloqueado,
      estado: cambios.estado,
    })
  })
}

onMounted(() => {
  void cargarTiposRemotos().catch((err: unknown) => {
    showError(obtenerMensajeError(err, 'No se pudieron cargar los tipos de asiento de Supabase.'))
  })
})

function abrirNuevo(): void {
  Object.assign(form, { nombre: '', descripcion: '', recargoPorcentaje: 10, colorHex: '#8b5cf6' })
  error.value = ''
  modalAbierto.value = true
}

async function crear(): Promise<void> {
  const nombre = form.nombre.trim()
  if (!nombre) {
    error.value = 'El nombre del tipo es obligatorio.'
    showError(error.value)
    return
  }
  if (tipos.value.some((t) => clave(t.nombre) === clave(nombre))) {
    error.value = 'Ya existe un tipo de asiento con ese nombre.'
    showError(error.value)
    return
  }
  if (!colorValido(form.colorHex)) {
    error.value = 'Selecciona un color hexadecimal válido para el tipo.'
    showError(error.value)
    return
  }
  if (!recargoValido(form.recargoPorcentaje)) {
    error.value = 'El recargo debe ser un número entre 0 y 200 %.'
    showError(error.value)
    return
  }

  try {
    const remoto = await crearTipoAsiento({
      nombre,
      colorHex: form.colorHex.trim().toUpperCase(),
      descripcion: form.descripcion.trim(),
      precioBase: Number(tarifaReferencia.value) || 0,
      recargoPorcentaje: Number(form.recargoPorcentaje),
    })
    const local = operacion.crearTipoAsiento({
      nombre: remoto.nombre,
      descripcion: remoto.descripcion,
      recargoPorcentaje: remoto.recargoPorcentaje,
      colorHex: remoto.colorHex,
    })
    operacion.actualizarTipoAsiento(local.id, {
      bloqueado: remoto.bloqueado,
      estado: remoto.estado,
    })
    registrarIdRemoto(remoto.nombre, remoto.id)
    modalAbierto.value = false
    error.value = ''
    showSuccess(`Tipo de asiento ${nombre} creado.`)
  } catch (err: unknown) {
    error.value = obtenerMensajeError(err, 'No se pudo crear el tipo de asiento.')
    showError(error.value)
  }
}

async function cambiarColor(tipo: TipoAsientoOperativo, event: Event): Promise<void> {
  const colorHex = (event.target as HTMLInputElement).value
  if (!colorValido(colorHex)) {
    showError('Selecciona un color hexadecimal válido para el tipo.')
    return
  }
  const id = idRemoto(tipo)
  if (id === null) {
    showError(`No se pudo resolver "${tipo.nombre}" en el catálogo remoto.`)
    return
  }
  try {
    await actualizarTipoAsiento(id, { colorHex })
    operacion.actualizarTipoAsiento(tipo.id, { colorHex })
  } catch (err: unknown) {
    showError(obtenerMensajeError(err, `No se pudo actualizar el color de ${tipo.nombre}.`))
  }
}

async function cambiarRecargo(tipo: TipoAsientoOperativo, event: Event): Promise<void> {
  const numero = Number((event.target as HTMLInputElement).value)
  if (!recargoValido(numero)) {
    showError('El recargo debe ser un número entre 0 y 200 %.')
    return
  }
  const valor = numero
  const id = idRemoto(tipo)
  if (id === null) {
    showError(`No se pudo resolver "${tipo.nombre}" en el catálogo remoto.`)
    return
  }
  try {
    await actualizarTipoAsiento(id, { recargoPorcentaje: valor })
    operacion.actualizarTipoAsiento(tipo.id, { recargoPorcentaje: valor })
    showSuccess(`Recargo de ${tipo.nombre} actualizado a ${valor} %.`)
  } catch (err: unknown) {
    showError(obtenerMensajeError(err, `No se pudo actualizar el recargo de ${tipo.nombre}.`))
  }
}

async function eliminar(tipo: TipoAsientoOperativo): Promise<void> {
  const aceptado = await confirm({
    title: 'Eliminar tipo de asiento',
    message: `¿Eliminar "${tipo.nombre}"? Dejará de estar disponible para nuevas ventas.`,
    confirmText: 'Eliminar',
    type: 'warning',
  })
  if (!aceptado) return

  const id = idRemoto(tipo)
  if (id === null) {
    showError(`No se pudo resolver "${tipo.nombre}" en el catálogo remoto.`)
    return
  }
  try {
    await eliminarTipoAsiento(id)
    idsRemotos.delete(clave(tipo.nombre))
    operacion.eliminarTipoAsiento(tipo.id)
    showSuccess(`Tipo ${tipo.nombre} eliminado.`)
  } catch (err: unknown) {
    showError(obtenerMensajeError(err, `No se pudo eliminar ${tipo.nombre}.`))
  }
}
</script>
