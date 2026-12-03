<template>
  <AppLayout v-if="mostrarLayout">
    <router-view />
  </AppLayout>
  <router-view v-else />
  <NotificationSystem />
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from './Presentation/Components/AppLayout.vue'
import NotificationSystem from './Presentation/Components/NotificationSystem.vue'
import { useMarca } from './Presentation/Composables/useMarca'

const route = useRoute()
const marca = useMarca()
// Las rutas públicas (portada y login) siempre se muestran a pantalla completa:
// al abrir http://localhost:5173 aparece el index, incluso con una sesión activa.
const isPublicRoute = computed(() => Boolean(route.meta?.public))
const mostrarLayout = computed(() => !isPublicRoute.value)

// El título sigue la identidad activa: genérica para superadmin/clientes/invitados.
watch(
  () => marca.nombre,
  (nombre) => {
    document.title = `${nombre} · Boletería`
  },
  { immediate: true },
)
</script>
