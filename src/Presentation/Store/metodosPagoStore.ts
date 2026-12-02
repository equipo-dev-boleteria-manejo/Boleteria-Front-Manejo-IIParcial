/**
 * metodosPagoStore.ts - Tarjetas guardadas por cuenta (demo local).
 * Persistencia aislada por usuario con degradación segura sin localStorage.
 */

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export interface MetodoPago {
  id: string
  alias: string
  marca: string
  ultimos4: string
  vencimiento: string
  principal: boolean
}

export interface NuevoMetodoPago {
  alias: string
  marca: string
  ultimos4: string
  vencimiento: string
}

const STORAGE_KEY = 'boleteria_metodos_pago_por_usuario'

function claveUsuario(usuario?: { id?: string; email?: string | null } | null): string {
  return usuario?.id || usuario?.email || 'invitado'
}

function idUnico(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `pago-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
}

function leerTodo(): Record<string, MetodoPago[]> {
  if (typeof window === 'undefined' || !window.localStorage) return {}
  try {
    const crudo = window.localStorage.getItem(STORAGE_KEY)
    const parseado = crudo ? JSON.parse(crudo) : {}
    return parseado && typeof parseado === 'object' ? parseado : {}
  } catch {
    return {}
  }
}

function escribirTodo(datos: Record<string, MetodoPago[]>): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(datos))
  } catch {
    // Se mantiene en memoria si no se puede persistir.
  }
}

export const useMetodosPagoStore = defineStore('metodosPago', () => {
  const items = ref<MetodoPago[]>([])
  const usuarioClave = ref<string>('invitado')

  const principal = computed(() => items.value.find((item) => item.principal) ?? null)
  const total = computed(() => items.value.length)

  function persistir(): void {
    const todo = leerTodo()
    todo[usuarioClave.value] = items.value
    escribirTodo(todo)
  }

  function cargar(usuario?: { id?: string; email?: string | null } | null): void {
    const clave = claveUsuario(usuario)
    if (usuarioClave.value === clave && items.value.length) return
    usuarioClave.value = clave
    const guardados = leerTodo()[clave]
    items.value = Array.isArray(guardados) && guardados.length
      ? guardados
      : [
          { id: idUnico(), alias: 'Visa personal', marca: 'Visa', ultimos4: '4242', vencimiento: '12/28', principal: true },
          { id: idUnico(), alias: 'Mastercard respaldo', marca: 'Mastercard', ultimos4: '8888', vencimiento: '08/27', principal: false },
        ]
    persistir()
  }

  function agregar(data: NuevoMetodoPago): MetodoPago {
    const metodo: MetodoPago = {
      id: idUnico(),
      alias: data.alias.trim(),
      marca: data.marca.trim(),
      ultimos4: data.ultimos4.replace(/\D/g, '').slice(-4),
      vencimiento: data.vencimiento.trim(),
      principal: items.value.length === 0,
    }
    items.value = [...items.value, metodo]
    persistir()
    return metodo
  }

  function hacerPrincipal(id: string): void {
    items.value = items.value.map((item) => ({ ...item, principal: item.id === id }))
    persistir()
  }

  function eliminar(id: string): void {
    const restantes = items.value.filter((item) => item.id !== id)
    if (restantes.length && !restantes.some((item) => item.principal)) {
      restantes[0] = { ...restantes[0], principal: true }
    }
    items.value = restantes
    persistir()
  }

  return {
    items,
    principal,
    total,
    cargar,
    agregar,
    hacerPrincipal,
    eliminar,
  }
})
