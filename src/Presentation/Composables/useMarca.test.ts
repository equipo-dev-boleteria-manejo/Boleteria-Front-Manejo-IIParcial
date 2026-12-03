// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { RolUsuario } from '../../Domain/Constants/EstadosSistema';
import { useAuthStore } from '../Store/authStore';
import { useThemeStore } from '../Store/themeStore';
import {
  COLOR_SISTEMA_PRIMARIO,
  COLOR_SISTEMA_SECUNDARIO,
  NOMBRE_SISTEMA,
  useMarca,
} from './useMarca';

describe('useMarca', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('expone valores simples para las plantillas y sin nombre de cooperativa para el superadmin', () => {
    const authStore = useAuthStore();
    authStore.user = {
      id: 'usr-super',
      email: 'admin.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
    };
    const themeStore = useThemeStore();

    expect(themeStore.nombre).not.toBe(NOMBRE_SISTEMA);

    const marca = useMarca();

    // Si estos fueran refs anidados, la plantilla haría marca.nombre.charAt(...) y reventaría.
    expect(typeof marca.nombre).toBe('string');
    expect(typeof marca.nombre.charAt).toBe('function');
    expect(marca.nombre).toBe(NOMBRE_SISTEMA);
    expect(marca.logoUrl).toBe('');
    expect(marca.usaIdentidadCooperativa).toBe(false);
  });

  it('usa la marca genérica del sistema para el superadmin', () => {
    const authStore = useAuthStore();
    authStore.user = {
      id: 'usr-super',
      email: 'admin.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
    };

    const marca = useMarca();
    expect(marca.nombre).toBe(NOMBRE_SISTEMA);
    expect(marca.colorPrimario).toBe(COLOR_SISTEMA_PRIMARIO);
    expect(marca.colorSecundario).toBe(COLOR_SISTEMA_SECUNDARIO);
    expect(marca.usaIdentidadCooperativa).toBe(false);

    // La cooperativa conserva su white-label: la marca genérica no la toca.
    expect(useThemeStore().nombre).not.toBe(NOMBRE_SISTEMA);
  });

  it('mantiene la identidad white-label para el personal de cooperativa', () => {
    const authStore = useAuthStore();
    authStore.user = {
      id: 'usr-oficinista',
      email: 'oficinista@cooperativa.ec',
      rol: RolUsuario.OFICINISTA,
    };
    const themeStore = useThemeStore();

    const marca = useMarca();

    expect(marca.usaIdentidadCooperativa).toBe(true);
    expect(marca.nombre).toBe(themeStore.nombre);
    expect(marca.colorPrimario).toBe(themeStore.colorPrimario);
  });
});
