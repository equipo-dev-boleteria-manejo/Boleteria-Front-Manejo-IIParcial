<template>
  <div
    class="w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-2xl"
    role="menu"
    aria-label="Opciones de perfil"
    @click.stop
  >
    <div class="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
      <p class="truncate text-xs font-black text-slate-900">{{ nombre }}</p>
      <p class="mt-0.5 truncate text-[10px] font-semibold text-slate-500">{{ email }}</p>
    </div>
    <router-link
      v-for="opcion in opciones"
      :key="opcion.to"
      :to="opcion.to"
      role="menuitem"
      class="flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
      @click="emitirSeleccion"
    >
      <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-base">{{ opcion.icono }}</span>
      <span class="min-w-0">
        <span class="block truncate">{{ opcion.etiqueta }}</span>
        <span v-if="opcion.descripcion" class="block truncate text-[10px] font-medium text-slate-400">{{ opcion.descripcion }}</span>
      </span>
    </router-link>
  </div>
</template>

<script setup lang="ts">
export interface OpcionPerfil {
  to: string
  etiqueta: string
  descripcion?: string
  icono: string
}

defineProps<{
  nombre: string
  email: string
  opciones: OpcionPerfil[]
}>()

const emit = defineEmits<{ seleccionado: [] }>()

function emitirSeleccion(): void {
  emit('seleccionado')
}
</script>
