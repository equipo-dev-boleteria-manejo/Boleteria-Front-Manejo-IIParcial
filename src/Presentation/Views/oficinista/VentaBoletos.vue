<template>
  <div class="space-y-4 max-w-7xl mx-auto font-sans">
    <!-- Cabecera propia de la venta en ventanilla (no es el buscador público) -->
    <section class="relative overflow-hidden rounded-3xl border p-5 text-white shadow-lg sm:p-6" :class="vista.cabecera" aria-label="Venta en Ventanilla">
      <div class="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true"></div>
      <div class="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-start gap-4">
          <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30">🎟️</div>
          <div>
            <p class="text-[11px] font-black uppercase tracking-[0.2em]" :class="vista.antetitulo">Punto de atención en terminal</p>
            <h1 class="mt-1 text-2xl font-black tracking-tight">Venta en Ventanilla</h1>
            <p class="mt-1 max-w-2xl text-xs leading-relaxed" :class="vista.descripcion">
              Registra la venta directa al pasajero: elige una salida, selecciona asientos,
              captura los datos de cada pasajero y cobra en efectivo o por transferencia.
            </p>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3">
          <div class="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/20">
            <p :class="vista.antetitulo">Atendido por</p>
            <p class="font-black">{{ vendedorNombre }}</p>
          </div>
          <div class="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/20">
            <p :class="vista.antetitulo">Fecha de venta</p>
            <p class="font-black">{{ fechaVenta }}</p>
          </div>
          <div class="col-span-2 rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/20 sm:col-span-1">
            <p :class="vista.antetitulo">Paso actual</p>
            <p class="font-black">{{ pasoVenta.titulo }}</p>
          </div>
        </div>
      </div>

      <!-- Progreso de la venta -->
      <ol class="relative mt-5 grid grid-cols-2 gap-2 border-t border-white/20 pt-4 sm:grid-cols-4" aria-label="Progreso de la venta">
        <li
          v-for="paso in pasosVenta"
          :key="paso.numero"
          class="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[11px] font-bold"
          :class="paso.activo
            ? `bg-white shadow-sm ${vista.acentoTexto}`
            : paso.completado
              ? 'bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-300/40'
              : 'bg-white/10 text-white/80 ring-1 ring-white/15'"
          :aria-current="paso.activo ? 'step' : undefined"
        >
          <span
            class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-black"
            :class="paso.activo ? 'bg-white/25 text-white' : paso.completado ? 'bg-emerald-400 text-emerald-950' : 'bg-white/15 text-white'"
          >{{ paso.completado && !paso.activo ? '✓' : paso.numero }}</span>
          <span>{{ paso.titulo }}</span>
        </li>
      </ol>
    </section>

    <!-- Paso 0: la cédula es obligatoria antes de buscar ruta o asiento -->
    <section
      class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      aria-label="Identificación del pasajero"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <InputBase
          id="cedula-principal-venta"
          v-model="cedulaPrincipal"
          label="Cédula del pasajero (obligatoria)"
          helper-text="Ingresa 10 o 13 dígitos antes de buscar una salida."
          placeholder="Ej. 1712345678"
          inputmode="numeric"
          :maxlength="13"
          :error="errorCedulaPrincipal"
          container-class="sm:max-w-sm"
          @blur="cedulaTocada = true"
        >
          <template #prefix>
            <span aria-hidden="true">🪪</span>
          </template>
        </InputBase>

        <div class="rounded-xl border px-3 py-2 text-xs font-semibold" :class="vista.chip">
          <p class="font-black" :class="cedulaPrincipalValida ? 'text-emerald-700' : 'text-amber-700'">
            {{ cedulaPrincipalValida ? '✅ Cédula verificada' : '⏳ Cédula pendiente' }}
          </p>
          <p v-if="clientePrincipal" class="mt-1 text-slate-600">
            {{ clientePrincipal.nombres }} {{ clientePrincipal.apellidos }}
          </p>
          <p v-else class="mt-1 text-slate-500">
            {{ cedulaPrincipalValida ? 'Sin datos guardados: completa los datos manualmente.' : 'El formulario de venta se habilita con una cédula válida.' }}
          </p>
        </div>
      </div>
    </section>

    <div
      v-if="!cedulaPrincipalValida"
      role="status"
      class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800"
    >
      Ingresa una cédula ecuatoriana válida (10 o 13 dígitos) para buscar salidas,
      seleccionar asientos, aplicar descuentos y registrar la venta.
    </div>

    <!-- Tarjetas de Métricas / KPIs de la jornada de ventas -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen de la jornada de ventas">
      <MetricCard
        title="Salidas disponibles"
        :value="cargando && !rutasFiltradas.length ? '—' : resumenRutas.total"
        icon="🛣️"
        description="Para los filtros aplicados"
        variant="default"
      />
      <MetricCard
        title="Buses con despacho"
        :value="cargando && !rutasFiltradas.length ? '—' : resumenRutas.conBus"
        icon="🚌"
        description="Unidades habilitadas"
        variant="info"
      />
      <MetricCard
        title="Asientos ofertados"
        :value="cargando && !rutasFiltradas.length ? '—' : resumenRutas.asientos"
        icon="💺"
        description="Capacidad total"
        variant="success"
      />
      <MetricCard
        title="Salidas directas"
        :value="cargando && !rutasFiltradas.length ? '—' : resumenRutas.directas"
        icon="⚡"
        description="Sin paradas intermedias"
        variant="warning"
      />
    </section>

    <!-- Paso 1: búsqueda de la salida a vender -->
    <div class="flex flex-wrap items-center justify-between gap-2 px-1">
      <p class="text-xs font-black uppercase tracking-wider text-slate-500">Buscar salida para la venta</p>
      <p class="text-[11px] text-slate-400">Luego elige los asientos y completa el cobro en esta misma pantalla.</p>
    </div>
    <div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
        <SelectFilter
          label="Origen:"
          v-model="filtroOrigen"
          :options="ciudadesOpciones"
          :disabled="!cedulaPrincipalValida"
        />
        <SelectFilter
          label="Destino:"
          v-model="filtroDestino"
          :options="ciudadesOpciones"
          :disabled="!cedulaPrincipalValida"
        />
        <div class="w-36">
          <InputBase
            v-model="filtroFecha"
            type="date"
            :min="hoy"
            placeholder="Fecha"
            :disabled="!cedulaPrincipalValida"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
        <SelectFilter
          label="Mostrar:"
          v-model="registrosPorPagina"
          :options="[
            { value: 5, label: '5 filas' },
            { value: 10, label: '10 filas' },
            { value: 20, label: '20 filas' },
          ]"
          :disabled="!cedulaPrincipalValida"
        />

        <ButtonBase
          type="submit"
          :class="vista.boton"
          :loading="cargando"
          :disabled="!cedulaPrincipalValida || cargando"
          @click="buscar"
        >
          <span aria-hidden="true">🔎</span>
          Buscar
        </ButtonBase>
        <ButtonBase
          v-if="hayFiltros"
          variant="outline"
          :disabled="!cedulaPrincipalValida || cargando"
          @click="limpiarFiltros"
        >
          Limpiar
        </ButtonBase>
      </div>
    </div>

    <template v-if="!rutaSeleccionada">
      <!-- Estado 1: CARGANDO -->
      <div
        v-if="cargando"
        class="rounded-2xl bg-white border border-slate-200 p-12 text-center shadow-sm space-y-4"
        aria-busy="true"
      >
        <div class="animate-spin h-8 w-8 mx-auto" :class="vista.acentoTexto">
          <svg class="w-full h-full" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <p class="text-xs font-bold text-slate-500 uppercase tracking-wider">Buscando rutas disponibles…</p>
      </div>

      <!-- Estado 2: VACÍO -->
      <div
        v-else-if="!rutasFiltradas.length"
        class="rounded-2xl bg-white border border-slate-200 p-16 text-center shadow-sm space-y-3"
      >
        <div class="text-4xl text-slate-300">{{ hojaEnBorrador ? '🗓️' : '🗺️' }}</div>
        <h3 class="text-base font-black text-slate-800">
          {{ hojaEnBorrador ? 'La hoja de ruta aún está en borrador' : 'No hay salidas para esos filtros' }}
        </h3>
        <p class="text-xs text-slate-500 max-w-sm mx-auto">
          {{
            hojaEnBorrador
              ? 'La venta se habilita cuando la hoja de esa fecha se guarda como final o se publica.'
              : 'Solo se muestran salidas programadas o en curso. Prueba con otra fecha u origen.'
          }}
        </p>
        <div class="pt-2">
          <ButtonBase
            variant="outline"
            size="sm"
            :disabled="!cedulaPrincipalValida"
            @click="limpiarFiltros"
          >
            Restablecer Filtros
          </ButtonBase>
        </div>
      </div>

      <!-- Estado 3: TABLA DE RUTAS -->
      <div v-else class="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm border-collapse" aria-label="Salidas disponibles para venta en ventanilla">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-600 tracking-wider">
              <tr>
                <th scope="col" class="px-6 py-3.5">Salida</th>
                <th scope="col" class="px-6 py-3.5">Origen → Destino</th>
                <th scope="col" class="px-6 py-3.5">Salida</th>
                <th scope="col" class="px-6 py-3.5">Bus</th>
                <th scope="col" class="px-6 py-3.5 text-center">Asientos</th>
                <th scope="col" class="px-6 py-3.5 text-center">Estado</th>
                <th scope="col" class="px-6 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
              <tr
                v-for="ruta in rutasPaginadas"
                :key="ruta.ruta.id"
                class="hover:bg-slate-50/50 transition-colors"
              >
                <td class="px-6 py-3">
                  <div class="font-bold text-slate-900 text-sm leading-tight">
                    {{ ruta.frecuencia?.identificadorFrecuencia || `Salida #${ruta.ruta.id}` }}
                  </div>
                  <div class="text-slate-400 text-xs">Salida #{{ ruta.ruta.id }}</div>
                </td>
                <td class="px-6 py-3">
                  <div class="font-bold text-slate-900">{{ ruta.origen }} → {{ ruta.destino }}</div>
                  <div class="text-slate-400 text-xs">{{ ruta.esDirecta ? 'Directo' : 'Con paradas' }}</div>
                </td>
                <td class="px-6 py-3 text-slate-500">
                  <div>{{ formatearFechaRuta(ruta.fecha) }}</div>
                  <div class="text-slate-400">{{ formatearHora(ruta.horaSalida) }}</div>
                </td>
                <td class="px-6 py-3">
                  <div class="font-bold text-slate-900">{{ ruta.bus?.numero || 'No asignado' }}</div>
                  <div v-if="ruta.bus?.placa" class="text-slate-400 text-xs">{{ ruta.bus.placa }}</div>
                  <span class="inline-block mt-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded border" :class="vista.chip">
                    {{ (ruta.bus?.pisos && ruta.bus.pisos > 1) || (ruta.totalAsientos && ruta.totalAsientos > 30) ? '2 Pisos (VIP/Estándar)' : '1 Piso' }}
                  </span>
                </td>
                <td class="px-6 py-3 text-center">
                  <span class="inline-flex items-center justify-center rounded-full px-2.5 py-1 text-[11px] font-bold" :class="vista.chip">
                    {{ ruta.totalAsientos || 'Sin configurar' }}
                  </span>
                </td>
                <td class="px-6 py-3 text-center">
                  <span
                    class="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs"
                    :class="claseEstadoRuta(ruta.estado)"
                  >
                    {{ ruta.estado }}
                  </span>
                </td>
                <td class="px-6 py-3 text-right">
                  <ButtonBase
                    size="sm"
                    :class="vista.boton"
                    :disabled="!cedulaPrincipalValida || !ruta.bus || !ruta.totalAsientos"
                    @click="seleccionarRuta(ruta)"
                  >
                    <span aria-hidden="true">🎟️</span>
                    {{ !cedulaPrincipalValida ? 'Ingresa cédula' : ruta.bus && ruta.totalAsientos ? 'Vender' : 'No disponible' }}
                  </ButtonBase>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <PaginationControls
          :current-page="paginaActual"
          :total-pages="totalPaginas"
          :total-items="rutasFiltradas.length"
          :items-per-page="registrosPorPagina"
          :has-prev-page="paginaActual > 1"
          :has-next-page="paginaActual < totalPaginas"
          @prev="paginaActual--"
          @next="paginaActual++"
          @set-page="(p) => (paginaActual = p)"
        />
      </div>
    </template>

    <template v-else>
      <CardBase padding="sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-start gap-3">
            <ButtonBase variant="outline" size="sm" @click="volverAlListado">
              <span aria-hidden="true">←</span>
              Volver
            </ButtonBase>
            <div>
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {{ rutaSeleccionada.frecuencia?.identificadorFrecuencia || `Salida #${rutaSeleccionada.ruta.id}` }}
              </p>
              <h2 class="text-lg font-black leading-tight text-slate-900">
                {{ rutaSeleccionada.origen }} → {{ rutaSeleccionada.destino }}
              </h2>
              <p class="text-xs font-semibold text-slate-500">
                {{ formatearFechaRuta(rutaSeleccionada.fecha) }} ·
                {{ formatearHora(rutaSeleccionada.horaSalida) }} ·
                Bus {{ rutaSeleccionada.bus?.numero || 'No asignado' }}
                <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ml-1.5 border" :class="vista.chip">
                  🚌 {{ (rutaSeleccionada.bus?.pisos && rutaSeleccionada.bus.pisos > 1) || (rutaSeleccionada.totalAsientos && rutaSeleccionada.totalAsientos > 30) ? 'Bus de 2 Pisos (VIP y Estándar)' : 'Bus de 1 Piso' }}
                </span>
              </p>
            </div>
          </div>

          <span
            class="rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider"
            :class="claseEstadoRuta(rutaSeleccionada.estado)"
          >
            {{ rutaSeleccionada.estado }}
          </span>
        </div>
      </CardBase>

      <!-- Tramo opcional: se guarda en el boleto cuando se elige un par de paradas -->
      <CardBase
        title="Tramo a vender"
        subtitle="Opcional. Si eliges dónde sube y baja el pasajero, el tramo queda registrado en cada boleto."
      >
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SelectFilter
            label="Subir en:"
            v-model="subirEn"
            :options="opcionesTramo"
            :disabled="!cedulaPrincipalValida"
            id="subir-en-venta"
          />
          <SelectFilter
            label="Bajar en:"
            v-model="bajarEn"
            :options="opcionesTramo"
            :disabled="!cedulaPrincipalValida"
            id="bajar-en-venta"
          />
        </div>
        <p v-if="tramoInvalido" class="mt-3 text-xs font-semibold text-red-600" role="alert">
          La parada de subida debe ir antes que la de bajada.
        </p>
        <p v-else-if="haySubRuta" class="mt-3 text-xs font-semibold text-emerald-700">
          Tramo registrado: {{ subirEn }} → {{ bajarEn }}
        </p>
      </CardBase>

      <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,1fr)]">
        <div class="space-y-6">
          <CardBase
            title="Mapa de asientos"
            subtitle="Los asientos ocupados ya tienen un boleto emitido o pendiente"
          >
            <div
              v-if="errorMapa"
              class="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <span aria-hidden="true">⚠️</span>
              <span>{{ errorMapa }}</span>
            </div>

            <SelectorAsientos
              :asientos="asientosMapa"
              :ocupados="asientosOcupados"
              :seleccionados="asientosSeleccionados"
              :precios-por-tipo="preciosPorTipo"
              :loading="cargandoMapa"
              @toggle="seleccionarAsiento"
            />
          </CardBase>

          <CardBase
            v-if="cantidadSeleccionada && !cedulaPrincipalValida"
            title="Datos de los pasajeros bloqueados"
            subtitle="La cédula del pasajero es obligatoria para continuar"
          >
            <p class="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
              Ingresa una cédula válida (10 o 13 dígitos) para capturar pasajeros,
              calcular descuentos y cobrar la venta.
            </p>
          </CardBase>

          <CardBase
            v-else-if="cantidadSeleccionada"
            title="Datos de los pasajeros"
            subtitle="Un pasajero distinto por cada asiento seleccionado"
          >
            <div
              v-if="hayCedulasDuplicadas"
              class="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800"
            >
              <span aria-hidden="true">⚠️</span>
              <span>
                La cédula {{ cedulasDuplicadas.join(', ') }} está repetida. Cada asiento debe tener un pasajero diferente.
              </span>
            </div>

            <FormularioPasajeros
              :pasajeros="pasajerosCalculados"
              @actualizar="manejarActualizar"
            />

            <p class="mt-3 rounded-xl border px-3 py-2 text-[11px] font-semibold" :class="vista.chip">
              🔎 Autocompletado por cédula: al ingresar 10 o 13 dígitos válidos, si el pasajero
              ya viajó con la cooperativa se completan sus nombres y apellidos automáticamente.
            </p>
          </CardBase>
        </div>

        <div class="space-y-6">
          <CardBase title="Resumen y cobro" class="xl:sticky xl:top-24">
            <div class="space-y-4">
              <div class="rounded-xl bg-slate-50 p-3.5 text-xs">
                <div class="flex items-center justify-between gap-3">
                  <span class="font-semibold text-slate-500">Asientos seleccionados</span>
                  <span class="font-black text-slate-900">{{ cantidadSeleccionada }}</span>
                </div>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <span
                    v-for="pasajero in pasajerosCalculados"
                    :key="pasajero.asientoId"
                    class="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200"
                  >
                    #{{ pasajero.asientoNumero }}
                    <span class="font-normal text-slate-400">{{ pasajero.tipoPasajero }}</span>
                  </span>
                  <span v-if="!cantidadSeleccionada" class="text-[11px] text-slate-400">
                    Selecciona uno o más asientos en el mapa.
                  </span>
                </div>
              </div>

              <div class="space-y-2 text-sm">
                <div class="flex items-center justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span class="font-semibold text-slate-700">${{ formatearPrecio(totalBase) }}</span>
                </div>
                <div v-if="ahorro > 0" class="flex items-center justify-between text-emerald-700">
                  <span>Descuentos</span>
                  <span class="font-semibold">-${{ formatearPrecio(ahorro) }}</span>
                </div>
                <div class="flex items-center justify-between border-t border-slate-200 pt-2">
                  <span class="font-bold text-slate-900">Total a cobrar</span>
                  <span class="text-lg font-black text-slate-900">${{ formatearPrecio(totalConDescuentos) }}</span>
                </div>
              </div>

              <div>
                <p class="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Método de pago
                </p>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="metodo in metodosPago"
                    :key="metodo"
                    type="button"
                    class="rounded-xl border px-3 py-2.5 text-xs font-bold transition"
                    :class="
                      metodoPago === metodo
                        ? [vista.botonSuave, 'ring-1']
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    "
                    :disabled="!cedulaPrincipalValida"
                    @click="metodoPago = metodo"
                  >
                    <span aria-hidden="true">{{ metodo === 'Efectivo' ? '💵' : '🏦' }}</span>
                    {{ metodo }}
                  </button>
                </div>
              </div>

              <p
                v-if="metodoPago === 'Transferencia'"
                class="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800"
              >
                La venta en ventanilla registra el pago como aprobado. Si el cliente
                transfiere desde su banco, verifica el abono antes de emitir los boletos.
              </p>

              <ButtonBase
                full-width
                size="lg"
                :class="vista.boton"
                :loading="enviando"
                :disabled="!puedeConfirmar || !cedulaPrincipalValida"
                @click="confirmar"
              >
                <span aria-hidden="true">🎟️</span>
                Registrar venta por ${{ formatearPrecio(totalConDescuentos) }}
              </ButtonBase>

              <p class="text-[11px] leading-relaxed text-slate-400">
                La disponibilidad de los asientos se verifica nuevamente al registrar la venta.
              </p>
            </div>
          </CardBase>
        </div>
      </div>
    </template>

    <ComprobanteBoletoModal
      v-model="mostrarComprobante"
      :boletos="comprobanteBoletos"
      :contexto="comprobanteContexto"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import CardBase from '../../Components/CardBase.vue'
import InputBase from '../../Components/InputBase.vue'
import ButtonBase from '../../Components/ButtonBase.vue'
import MetricCard from '../../Components/MetricCard.vue'
import PaginationControls from '../../Components/PaginationControls.vue'
import SelectFilter from '../../Components/SelectFilter.vue'
import SelectorAsientos from '../../Components/SelectorAsientos.vue'
import FormularioPasajeros from '../../Components/FormularioPasajeros.vue'
import ComprobanteBoletoModal from '../../Components/ComprobanteBoletoModal.vue'
import { useAuthStore } from '../../Store/authStore'
import { useOperacionStore } from '../../Store/operacionStore'
import { useRutas } from '../../Composables/useRutas'
import { useControlBoletos } from '../../Composables/useControlBoletos'
import { useSeleccionCompra } from '../../Composables/useSeleccionCompra'
import { useFeedback } from '../../Composables/useFeedback'
import { useVistaTema } from '../../Composables/useVistaTema'
import {
  construirRutasDisponibles,
  formatearFechaRuta,
  formatearHora,
  frecuenciaOperativaDeRuta,
  type RutaDisponible,
} from '../../Utils/rutasDisponibles'
import {
  MENSAJE_SESION_REQUERIDA,
  MENSAJE_SUPABASE_NO_CONFIGURADO,
  obtenerMensajeError,
  supabaseConfigurado,
} from '../../Utils/configuracion'
import {
  esCedulaEcuatoriana,
  mensajeCedulaInvalida,
  normalizarCedula,
} from '../../Utils/validacionCedula'
import type { Boleto } from '../../../Domain/Entities/Boleto'

type MetodoPagoVentanilla = 'Efectivo' | 'Transferencia'

interface ContextoComprobanteVista {
  origen: string
  destino: string
  fecha: string
  horaSalida: string
  metodoPago: string
  estado: string
  total: number
  ventaId?: number
  mensaje: string
}

const authStore = useAuthStore()
const vista = useVistaTema()
const operacion = useOperacionStore()
const { showError, showSuccess } = useFeedback()
const {
  rutas,
  buses,
  frecuencias,
  cargarRutas,
  cargarBuses,
  cargarFrecuencias,
} = useRutas()
const { venderEnVentanilla, loading: cargandoVenta } = useControlBoletos()
const {
  asientosMapa,
  asientosOcupados,
  asientosSeleccionados,
  preciosPorTipo,
  loading: cargandoMapa,
  error: errorMapa,
  cantidadSeleccionada,
  totalBase,
  totalConDescuentos,
  ahorro,
  pasajerosCalculados,
  pasajerosValidos,
  cedulasDuplicadas,
  hayCedulasDuplicadas,
  cargarMapa,
  alternarAsiento,
  actualizarDatos,
  limpiarSeleccion,
  pasajerosParaVentanilla,
} = useSeleccionCompra()

const hoy = new Date().toISOString().slice(0, 10)
const cedulaPrincipal = ref('')
const cedulaTocada = ref(false)
const filtroOrigen = ref('')
const filtroDestino = ref('')
const filtroFecha = ref('')
const cargando = ref(false)
const rutaSeleccionada = ref<RutaDisponible | null>(null)
const subirEn = ref('')
const bajarEn = ref('')
const metodoPago = ref<MetodoPagoVentanilla>('Efectivo')
const enviando = ref(false)
const mostrarComprobante = ref(false)
const comprobanteBoletos = ref<Boleto[]>([])
const comprobanteContexto = ref<ContextoComprobanteVista | null>(null)

const paginaActual = ref(1)
const registrosPorPagina = ref(10)

const metodosPago: MetodoPagoVentanilla[] = ['Efectivo', 'Transferencia']

const rutasDisponibles = computed(() =>
  construirRutasDisponibles(rutas.value, frecuencias.value, buses.value),
)

const puntosTramo = computed(() => {
  const item = rutaSeleccionada.value
  if (!item) return [] as Array<{ ciudad: string; orden: number }>

  const normal = (valor: string) => valor.trim().toLowerCase()
  const origen = item.origen || 'Origen'
  const destino = item.destino || 'Destino'
  const puntos = [{ ciudad: origen, orden: 0 }]

  ;[...(item.frecuencia?.paradas ?? [])]
    .sort((a, b) => a.orden - b.orden)
    .filter((parada) => parada.permiteVenta !== false)
    .forEach((parada) => {
      const ciudad = String(parada.ciudad ?? '').trim()
      if (
        !ciudad ||
        normal(ciudad) === normal(origen) ||
        normal(ciudad) === normal(destino) ||
        puntos.some((punto) => normal(punto.ciudad) === normal(ciudad))
      ) {
        return
      }
      puntos.push({ ciudad, orden: Number(parada.orden ?? puntos.length) })
    })

  puntos.push({ ciudad: destino, orden: puntos.length })
  return puntos
})

const opcionesTramo = computed(() => [
  { value: '', label: 'Ruta completa' },
  ...puntosTramo.value.slice(1, -1).map((punto) => ({
    value: punto.ciudad,
    label: punto.ciudad,
  })),
])

const tramoInvalido = computed(() => {
  if (!subirEn.value && !bajarEn.value) return false
  if (!subirEn.value || !bajarEn.value) return true
  const indiceSubida = puntosTramo.value.findIndex((punto) => punto.ciudad === subirEn.value)
  const indiceBajada = puntosTramo.value.findIndex((punto) => punto.ciudad === bajarEn.value)
  return indiceSubida < 0 || indiceBajada < 0 || indiceSubida >= indiceBajada
})

const haySubRuta = computed(() => Boolean(subirEn.value && bajarEn.value && !tramoInvalido.value))

const ciudadesDisponibles = computed(() => {
  const ciudades = new Set<string>()
  frecuencias.value.forEach((frecuencia) => {
    ciudades.add(frecuencia.ciudadOrigen)
    ciudades.add(frecuencia.ciudadDestino)
    frecuencia.paradas.forEach((parada) => ciudades.add(parada.ciudad))
  })
  return Array.from(ciudades).sort((a, b) => a.localeCompare(b))
})

const ciudadesOpciones = computed(() => [
  { value: '', label: 'Todos' },
  ...ciudadesDisponibles.value.map((ciudad) => ({ value: ciudad, label: ciudad })),
])

const rutasFiltradas = computed(() =>
  rutasDisponibles.value.filter((item) => {
    const frecuenciaLocal = frecuenciaOperativaDeRuta(item, operacion.frecuencias)
    if (
      !operacion.ventaHabilitada(
        frecuenciaLocal?.grupoId ?? null,
        item.fecha,
        frecuenciaLocal?.id ?? null,
      )
    ) {
      return false
    }

    if (filtroFecha.value) {
      if (item.fecha !== filtroFecha.value) return false
    } else if (item.fecha < hoy) {
      return false
    }

    if (filtroOrigen.value.trim() && !coincideCiudad(item, filtroOrigen.value, 'origen')) {
      return false
    }
    if (filtroDestino.value.trim() && !coincideCiudad(item, filtroDestino.value, 'destino')) {
      return false
    }

    return true
  }),
)

const hojaEnBorrador = computed(() => {
  if (!filtroFecha.value) return false
  const fecha = filtroFecha.value
  return operacion.hojas.some(
    (hoja) =>
      hoja.estado === 'Borrador' &&
      fecha >= hoja.fechaInicio &&
      fecha <= operacion.sumarDias(hoja.fechaInicio, hoja.dias - 1),
  )
})

const resumenRutas = computed(() => {
  const lista = rutasFiltradas.value
  return {
    total: lista.length,
    conBus: lista.filter((ruta) => ruta.bus).length,
    asientos: lista.reduce((acc, ruta) => acc + (ruta.totalAsientos || 0), 0),
    directas: lista.filter((ruta) => ruta.esDirecta).length,
  }
})

const totalPaginas = computed(() =>
  Math.max(1, Math.ceil(rutasFiltradas.value.length / registrosPorPagina.value)),
)

const rutasPaginadas = computed(() => {
  const inicio = (paginaActual.value - 1) * registrosPorPagina.value
  return rutasFiltradas.value.slice(inicio, inicio + registrosPorPagina.value)
})

const hayFiltros = computed(
  () => Boolean(filtroOrigen.value.trim() || filtroDestino.value.trim() || filtroFecha.value),
)

const cedulaPrincipalNormalizada = computed(() => normalizarCedula(cedulaPrincipal.value))
const cedulaPrincipalValida = computed(() => esCedulaEcuatoriana(cedulaPrincipal.value))
const errorCedulaPrincipal = computed(() => {
  if (!cedulaTocada.value && !cedulaPrincipal.value) return null
  return cedulaPrincipalValida.value ? null : mensajeCedulaInvalida(cedulaPrincipal.value)
})
const clientePrincipal = computed(() =>
  cedulaPrincipalValida.value
    ? operacion.buscarClientePorCedula(cedulaPrincipalNormalizada.value)
    : undefined,
)
const cedulaPrincipalRepetida = computed(
  () =>
    cedulaPrincipalValida.value &&
    pasajerosCalculados.value.filter(
      (pasajero) => normalizarCedula(pasajero.cedula) === cedulaPrincipalNormalizada.value,
    ).length > 1,
)

const puedeConfirmar = computed(
  () =>
    cedulaPrincipalValida.value &&
    !cedulaPrincipalRepetida.value &&
    !tramoInvalido.value &&
    Boolean(rutaSeleccionada.value) &&
    Boolean(authStore.user?.id) &&
    pasajerosValidos.value &&
    !enviando.value &&
    !cargandoVenta.value,
)

const vendedorNombre = computed(
  () =>
    authStore.user?.nombre ||
    authStore.user?.nombres ||
    authStore.user?.email?.split('@')[0] ||
    'Oficinista',
)

const fechaVenta = new Date().toLocaleDateString('es-EC', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const pasoActual = computed(() => {
  if (!rutaSeleccionada.value) return 1
  if (!cantidadSeleccionada.value) return 2
  if (!pasajerosValidos.value) return 3
  return 4
})

const pasosVenta = computed(() =>
  [
    { numero: 1, titulo: 'Buscar salida' },
    { numero: 2, titulo: 'Elegir asientos' },
    { numero: 3, titulo: 'Datos y descuentos' },
    { numero: 4, titulo: 'Cobro y boleto' },
  ].map((paso) => ({
    ...paso,
    activo: paso.numero === pasoActual.value,
    completado: paso.numero < pasoActual.value,
  })),
)

const pasoVenta = computed(
  () => pasosVenta.value.find((paso) => paso.activo) ?? pasosVenta.value[0],
)

watch([filtroOrigen, filtroDestino, filtroFecha, registrosPorPagina], () => {
  paginaActual.value = 1
})

/**
 * La cédula capturada primero identifica al pasajero principal: precarga su
 * cédula en el primer asiento y, si existe en el catálogo, sus datos. Las
 * banderas de descuento siguen calculándose en `useSeleccionCompra` con la
 * información de ese pasajero.
 */
watch(
  [cedulaPrincipalValida, cedulaPrincipalNormalizada, clientePrincipal],
  ([valida, cedula, cliente]) => {
    if (!valida || !cedula) return
    const primerAsiento = asientosSeleccionados.value[0]
    if (!primerAsiento) return

    actualizarDatos(primerAsiento, {
      cedula,
      ...(cliente ? { nombres: cliente.nombres, apellidos: cliente.apellidos } : {}),
    })
  },
)

function coincideCiudad(
  item: RutaDisponible,
  filtro: string,
  tipo: 'origen' | 'destino',
): boolean {
  const texto = filtro.trim().toLowerCase()
  if (!texto) return true

  const ciudades = new Set<string>([
    tipo === 'origen' ? item.origen : item.destino,
    ...(item.frecuencia?.paradas.map((parada) => parada.ciudad) ?? []),
  ])

  return Array.from(ciudades).some((ciudad) => ciudad.toLowerCase().includes(texto))
}

async function cargarDatos(): Promise<void> {
  if (!supabaseConfigurado) {
    showError(MENSAJE_SUPABASE_NO_CONFIGURADO)
    return
  }

  cargando.value = true

  try {
    await Promise.all([cargarRutas(), cargarFrecuencias(), cargarBuses()])
  } catch (error) {
    showError(
      obtenerMensajeError(
        error,
        'No se pudieron cargar las rutas disponibles para la venta.',
      ),
    )
  } finally {
    cargando.value = false
  }
}

function buscar(): void {
  cedulaTocada.value = true
  if (!cedulaPrincipalValida.value) {
    showError(mensajeCedulaInvalida(cedulaPrincipal.value))
    return
  }
  void cargarDatos()
}

function limpiarFiltros(): void {
  filtroOrigen.value = ''
  filtroDestino.value = ''
  filtroFecha.value = ''
  paginaActual.value = 1
}

function seleccionarAsiento(asiento: Parameters<typeof alternarAsiento>[0]): boolean {
  if (!cedulaPrincipalValida.value) {
    cedulaTocada.value = true
    showError(mensajeCedulaInvalida(cedulaPrincipal.value))
    return false
  }
  return alternarAsiento(asiento)
}

function tarifaBaseDe(item: RutaDisponible): number | undefined {
  const tarifa = Number(item.frecuencia?.tarifaBase ?? 0)
  return Number.isFinite(tarifa) && tarifa > 0 ? tarifa : undefined
}

async function seleccionarRuta(item: RutaDisponible): Promise<void> {
  if (!cedulaPrincipalValida.value) {
    cedulaTocada.value = true
    showError(mensajeCedulaInvalida(cedulaPrincipal.value))
    return
  }

  rutaSeleccionada.value = item
  subirEn.value = ''
  bajarEn.value = ''
  metodoPago.value = 'Efectivo'

  if (!item.ruta.id) {
    showError('La ruta seleccionada no tiene un identificador válido.')
    return
  }
  if (!item.bus) {
    showError('No se encontró el bus asignado a esta ruta.')
    return
  }

  try {
    await cargarMapa({
      rutaId: item.ruta.id,
      busId: item.ruta.busId,
      totalAsientos: item.totalAsientos,
      estructura: item.estructura,
      tarifaBase: tarifaBaseDe(item),
    })
  } catch (error) {
    showError(
      obtenerMensajeError(error, 'No se pudo cargar el mapa de asientos de la ruta.'),
    )
  }
}

function volverAlListado(): void {
  rutaSeleccionada.value = null
  subirEn.value = ''
  bajarEn.value = ''
  limpiarSeleccion()
}

function manejarActualizar(
  asientoId: number,
  cambios: Parameters<typeof actualizarDatos>[1],
): void {
  actualizarDatos(asientoId, cambios)
  if (cambios.cedula && cambios.cedula.replace(/\D/g, '').length === 10) {
    const cliente = operacion.buscarClientePorCedula(cambios.cedula)
    if (cliente) {
      actualizarDatos(asientoId, {
        nombres: cliente.nombres,
        apellidos: cliente.apellidos,
      })
    }
  }
}

async function recargarMapa(): Promise<void> {
  const actual = rutaSeleccionada.value
  if (!actual?.ruta.id || !actual.bus) return

  try {
    await cargarMapa({
      rutaId: actual.ruta.id,
      busId: actual.ruta.busId,
      totalAsientos: actual.totalAsientos,
      estructura: actual.estructura,
      tarifaBase: tarifaBaseDe(actual),
    })
  } catch {
    /* El error ya se reporta al cargar el mapa. */
  }
}

async function confirmar(): Promise<void> {
  if (!cedulaPrincipalValida.value) {
    cedulaTocada.value = true
    showError(mensajeCedulaInvalida(cedulaPrincipal.value))
    return
  }
  if (cedulaPrincipalRepetida.value) {
    showError('La cédula ingresada ya está asignada a otro asiento de esta venta.')
    return
  }
  if (tramoInvalido.value) {
    showError('Corrige el tramo: la parada de subida debe ir antes que la de bajada.')
    return
  }

  const actual = rutaSeleccionada.value
  if (!actual?.ruta.id) {
    showError('Selecciona una ruta antes de registrar la venta.')
    return
  }
  if (!authStore.user?.id) {
    showError(MENSAJE_SESION_REQUERIDA)
    return
  }
  if (!pasajerosValidos.value) {
    showError(
      hayCedulasDuplicadas.value
        ? 'No se puede repetir la cédula entre asientos. Corrige los datos de los pasajeros.'
        : 'Completa correctamente los datos de todos los pasajeros.',
    )
    return
  }

  enviando.value = true

  try {
    const resultado = await venderEnVentanilla({
      usuarioVendedorId: authStore.user.id,
      ruta: {
        id: actual.ruta.id,
        estado: actual.estado,
        origen: actual.origen,
        destinoFinal: actual.destino,
        esDirecto: actual.esDirecta,
      },
      ciudadDestinoVenta: actual.destino,
      paradaDestinoId: null,
      metodoPago: metodoPago.value,
      pasajeros: pasajerosParaVentanilla(),
      costoBaseFrecuencia: tarifaBaseDe(actual),
      subRutaOrigen: haySubRuta.value ? subirEn.value : null,
      subRutaDestino: haySubRuta.value ? bajarEn.value : null,
    })

    comprobanteBoletos.value = (resultado.boletos ?? []) as Boleto[]
    comprobanteContexto.value = {
      origen: actual.origen,
      destino: actual.destino,
      fecha: actual.fecha,
      horaSalida: actual.horaSalida,
      metodoPago: metodoPago.value,
      estado: 'Emitido',
      total: Number(resultado.total ?? 0),
      ventaId: resultado.ventaId,
      mensaje:
        'Venta registrada en ventanilla. Entrega los boletos al pasajero y conserva el comprobante.',
    }
    mostrarComprobante.value = true
    showSuccess('Venta en ventanilla registrada correctamente.')
    await recargarMapa()
  } catch (error) {
    showError(
      obtenerMensajeError(error, 'No se pudo registrar la venta en ventanilla.'),
    )
  } finally {
    enviando.value = false
  }
}

function claseEstadoRuta(estado: string): string {
  const normalizado = String(estado ?? '').toLowerCase()
  if (normalizado.includes('cancel')) return 'bg-red-50 text-red-700'
  if (normalizado.includes('curso')) return 'bg-blue-50 text-blue-700'
  if (normalizado.includes('final')) return 'bg-slate-100 text-slate-500'
  return 'bg-emerald-50 text-emerald-700'
}

function formatearPrecio(valor: number): string {
  return Number(valor ?? 0).toFixed(2)
}

onMounted(() => {
  void cargarDatos()
})
</script>
