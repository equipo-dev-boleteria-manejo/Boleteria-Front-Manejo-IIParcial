<template>
  <div class="space-y-4 max-w-7xl mx-auto font-sans">
    <!-- Vista propia del cliente: compra online desde su cuenta -->
    <section class="relative overflow-hidden rounded-3xl p-5 text-white shadow-lg" :class="vista.cabecera">
      <div class="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl ring-1 ring-white/30">
            🎟️
          </div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">
              Compra online · mi cuenta
            </p>
            <h1 class="mt-1 text-xl font-black tracking-tight sm:text-2xl">Comprar boleto</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Elige tu origen, destino y fecha. Compara las frecuencias disponibles, selecciona
              tus asientos y confirma el pago con tus datos guardados o los de cada pasajero.
            </p>
          </div>
        </div>
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <span class="rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold ring-1 ring-white/20" :class="vista.descripcion">
            1. Buscar
          </span>
          <span class="rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold ring-1 ring-white/20" :class="vista.descripcion">
            2. Elegir asientos
          </span>
          <span class="rounded-xl bg-white px-3 py-2 text-[11px] font-black shadow-sm" :class="vista.acentoTexto">
            3. Pagar
          </span>
        </div>
      </div>
    </section>

    <!-- El flujo de búsqueda, resultados y pago se comparte con la portada pública -->
    <BuscarRutas :key="claveFlujo" :ocultar-cabecera="true" />
  </div>
</template>

<script setup lang="ts">
import { provide, ref } from 'vue'
import BuscarRutas from './BuscarRutas.vue'
import { useVistaTema } from '../../Composables/useVistaTema'
import { REINICIO_COMPRA } from '../../Composables/reinicioCompra'

const vista = useVistaTema()

// Cambiar la clave remonta BuscarRutas y limpia su selección manteniendo al
// cliente en su vista de compra; no hace falta redirigir al buscador público.
const claveFlujo = ref(0)

provide(REINICIO_COMPRA, () => {
  claveFlujo.value += 1
})
</script>
