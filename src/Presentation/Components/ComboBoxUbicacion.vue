<template>
  <div class="relative" :class="containerClass">
    <input
      :id="id"
      type="text"
      role="combobox"
      :value="texto"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :aria-expanded="abierto"
      :aria-controls="listId"
      aria-autocomplete="list"
      autocomplete="off"
      class="w-full rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-slate-900 placeholder-slate-400 outline-none transition-colors focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
      :class="
        error
          ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
          : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
      "
      @input="alEscribir"
      @focus="abrir"
      @blur="cerrar"
      @keydown.down.prevent="mover(1)"
      @keydown.up.prevent="mover(-1)"
      @keydown.enter.prevent="seleccionarActivo"
      @keydown.esc="cerrar"
    />
    <span
      class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
      aria-hidden="true"
    >
      🔍
    </span>

    <!-- Se mantiene en el DOM (v-show) para que el listado sea inspeccionable también en SSR. -->
    <ul
      v-show="abierto"
      :id="listId"
      role="listbox"
      :aria-label="ariaLabel"
      class="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
    >
      <li
        v-for="(opcion, indice) in opcionesFiltradas"
        :key="opcion"
        role="option"
        :aria-selected="opcion === modelValue"
        class="cursor-pointer px-3 py-2 text-sm transition-colors"
        :class="
          indice === indiceActivo
            ? 'bg-blue-50 font-bold text-blue-700'
            : 'text-slate-700 hover:bg-slate-50'
        "
        @mousedown.prevent="seleccionar(opcion)"
      >
        {{ opcion }}
      </li>
      <li v-if="!opcionesFiltradas.length" class="px-3 py-2 text-xs font-semibold text-slate-400">
        No hay ubicaciones que coincidan con la búsqueda.
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface Props {
  /** Valor elegido, siempre en el formato "Provincia - Cantón". */
  modelValue?: string
  /** Catálogo completo de ubicaciones disponibles. */
  opciones?: readonly string[]
  id?: string
  ariaLabel?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  error?: string | null
  containerClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  opciones: () => [],
  id: () => `combo-ubicacion-${Math.random().toString(36).slice(2, 9)}`,
  ariaLabel: 'Ubicaciones disponibles',
  placeholder: 'Escribe para buscar una provincia o cantón',
  disabled: false,
  required: false,
  error: null,
  containerClass: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const texto = ref(props.modelValue ?? '')
const abierto = ref(false)
const indiceActivo = ref(-1)
const listId = computed(() => `${props.id}-opciones`)

function normalizar(valor: string): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

watch(
  () => props.modelValue,
  (valor) => {
    if ((valor ?? '') !== texto.value) texto.value = valor ?? ''
  },
)

// Mientras el usuario escribe, el propio texto es el filtro (sin distinguir tildes ni mayúsculas).
const opcionesFiltradas = computed(() => {
  const filtro = normalizar(texto.value)
  if (!filtro || filtro === normalizar(props.modelValue ?? '')) return [...props.opciones]
  return props.opciones.filter((opcion) => normalizar(opcion).includes(filtro))
})

function alEscribir(event: Event): void {
  const valor = (event.target as HTMLInputElement).value
  texto.value = valor
  indiceActivo.value = -1
  abierto.value = true
  emit('update:modelValue', valor)
}

function abrir(): void {
  if (props.disabled) return
  abierto.value = true
  indiceActivo.value = props.opciones.findIndex((opcion) => opcion === props.modelValue)
}

function cerrar(): void {
  abierto.value = false
  indiceActivo.value = -1
}

function seleccionar(opcion: string): void {
  texto.value = opcion
  emit('update:modelValue', opcion)
  cerrar()
}

function mover(paso: number): void {
  if (props.disabled) return
  if (!abierto.value) {
    abierto.value = true
    return
  }
  const total = opcionesFiltradas.value.length
  if (!total) return
  indiceActivo.value = (indiceActivo.value + paso + total) % total
}

function seleccionarActivo(): void {
  const opcion = opcionesFiltradas.value[indiceActivo.value]
  if (opcion) seleccionar(opcion)
}
</script>
