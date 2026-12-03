import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { loginUseCase } from '../../Application/UseCases/Login';
import type { Usuario } from '../../Domain/Entities/Usuario';
import { RolUsuario } from '../../Domain/Constants/EstadosSistema';
import { supabase } from '../../Infrastructure/Api/supabaseClient';
import { supabaseConfigurado } from '../Utils/configuracion';

export interface UserProfile {
  id: string;
  email: string;
  nombre?: string;
  nombres?: string;
  apellidos?: string;
  rol?: RolUsuario | string;
  cedula?: string;
  cooperativaId?: number | null;
  telefono?: string;
  fotoUrl?: string;
}

const STORAGE_KEY = 'boleteria_auth_user_profile';
const PERFIL_LOCAL_KEY = 'boleteria_perfiles_locales';

interface DatosPerfilLocal {
  telefono?: string;
  fotoUrl?: string;
}

function leerPerfilesLocales(): Record<string, DatosPerfilLocal> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const crudo = window.localStorage.getItem(PERFIL_LOCAL_KEY);
    const parseado = crudo ? JSON.parse(crudo) : {};
    return parseado && typeof parseado === 'object' ? parseado : {};
  } catch {
    return {};
  }
}

function guardarPerfilesLocales(datos: Record<string, DatosPerfilLocal>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PERFIL_LOCAL_KEY, JSON.stringify(datos));
  } catch {
    // Cuota excedida o almacenamiento deshabilitado: el perfil sigue vivo en memoria.
  }
}

function clavePerfil(perfil: Pick<UserProfile, 'id' | 'email'>): string {
  return perfil.id || perfil.email || 'invitado';
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserProfile | null>(null);
  const loading = ref(false);
  const error = ref('');
  const ready = ref(false);

  const isAuthenticated = computed(() => !!user.value);
  const role = computed(() => user.value?.rol || RolUsuario.CLIENTE);

  const mapUsuarioToProfile = (usuario: Usuario): UserProfile => {
    const perfil: UserProfile = {
      id: usuario.id || '',
      email: usuario.email,
      nombre: usuario.nombreCompleto,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      rol: usuario.rol,
      cedula: usuario.cedula?.valor,
      cooperativaId: usuario.cooperativaId,
    };
    const local = leerPerfilesLocales()[clavePerfil(perfil)];
    return local ? { ...perfil, ...local } : perfil;
  };

  async function persistirPerfilEnSupabase(perfil: UserProfile): Promise<void> {
    if (!supabaseConfigurado || !perfil.id) return;
    const { error: updateError } = await supabase
      .from('Usuarios')
      .update({
        Telefono: perfil.telefono ?? null,
        FotoUrl: perfil.fotoUrl ?? null,
      })
      .eq('Id', perfil.id);
    if (updateError) throw updateError;
  }

  /**
   * Actualiza los datos editables del perfil en la sesión activa, conserva
   * caché local y sincroniza con Supabase. Nunca modifica rol, cédula ni cooperativa.
   */
  const actualizarPerfil = (datos: DatosPerfilLocal): UserProfile | null => {
    if (!user.value) return null;

    const perfil: UserProfile = {
      ...user.value,
      telefono: datos.telefono !== undefined ? datos.telefono : user.value.telefono,
      fotoUrl: datos.fotoUrl !== undefined ? datos.fotoUrl : user.value.fotoUrl,
    };
    user.value = perfil;

    const perfiles = leerPerfilesLocales();
    perfiles[clavePerfil(perfil)] = {
      telefono: perfil.telefono,
      fotoUrl: perfil.fotoUrl,
    };
    guardarPerfilesLocales(perfiles);

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(perfil));
      } catch {
        // El perfil en memoria es la fuente de verdad para la sesión.
      }
    }

    void persistirPerfilEnSupabase(perfil).catch(() => {
      // La caché local mantiene el cambio; se puede reintentar al recargar.
    });

    return perfil;
  };

  const login = async (email: string, password: string) => {
    loading.value = true;
    error.value = '';
    try {
      const sesion = await loginUseCase.execute({ email, password });
      user.value = mapUsuarioToProfile(sesion.usuario);
      return sesion;
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Error al iniciar sesión';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  const logout = async () => {
    loading.value = true;
    error.value = '';
    try {
      await loginUseCase.logout();
    } catch (err: unknown) {
      error.value = err instanceof Error ? err.message : 'Error al cerrar sesión';
    } finally {
      // La sesión local siempre se cierra, aunque Supabase falle, para que el
      // guard de rutas no devuelva al usuario al panel después de salir.
      user.value = null;
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(STORAGE_KEY);
      }
      loading.value = false;
    }
  };

  const initializeAuth = async () => {
    loading.value = true;
    try {
      const currentUser = await loginUseCase.getCurrentUser();
      if (currentUser) {
        user.value = mapUsuarioToProfile(currentUser);
      } else {
        // Principio Fail-Closed: Sin sesión legítima en Supabase Auth, corte inmediato.
        // Se destruye cualquier perfil previo o servilleta en localStorage.
        user.value = null;
        if (typeof window !== 'undefined' && window.localStorage) {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      user.value = null;
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(STORAGE_KEY);
      }
    } finally {
      loading.value = false;
      ready.value = true;
    }
  };

  return {
    user,
    loading,
    error,
    ready,
    isAuthenticated,
    role,
    login,
    logout,
    initializeAuth,
    actualizarPerfil,
  };
});
