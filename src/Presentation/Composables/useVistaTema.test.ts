// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { RolUsuario } from '../../Domain/Constants/EstadosSistema';
import { useAuthStore } from '../Store/authStore';
import { useOperacionStore } from '../Store/operacionStore';
import { useThemeStore } from '../Store/themeStore';
import { useVistaTema } from './useVistaTema';

describe('useVistaTema', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it.each([
    {
      caso: 'superadmin',
      email: 'admin.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
      clave: 'superadmin',
      clase: 'from-indigo-900',
    },
    {
      caso: 'administrador de cooperativa',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
      clave: 'admin',
      clase: 'tema-cabecera',
    },
    {
      caso: 'encargado',
      email: 'encargado.demo@boleteria-demo.com',
      rol: RolUsuario.ENCARGADO,
      clave: 'oficinista',
      clase: 'tema-cabecera',
    },
    {
      caso: 'oficinista',
      email: 'oficinista.demo@boleteria-demo.com',
      rol: RolUsuario.OFICINISTA,
      clave: 'oficinista',
      clase: 'tema-cabecera',
    },
    {
      caso: 'ayudante',
      email: 'ayudante.demo@boleteria-demo.com',
      rol: RolUsuario.AYUDANTE,
      clave: 'chofer',
      clase: 'tema-cabecera',
    },
    {
      caso: 'chofer',
      email: 'chofer.demo@boleteria-demo.com',
      rol: RolUsuario.CHOFER,
      clave: 'chofer',
      clase: 'tema-cabecera',
    },
    {
      caso: 'cliente',
      email: 'cliente.demo@boleteria-demo.com',
      rol: RolUsuario.CLIENTE,
      clave: 'cliente',
      clase: 'from-rose-700',
    },
  ])('aplica el tema del $caso', (datos) => {
    const authStore = useAuthStore();
    authStore.user = {
      id: `usr-${datos.clave}`,
      email: datos.email,
      rol: datos.rol,
    };

    const vista = useVistaTema();
    expect(vista.value.clave).toBe(datos.clave);
    expect(vista.value.cabecera).toContain(datos.clase);
    expect(vista.value.boton).toContain('text-white');
    if (datos.clase === 'tema-cabecera') {
      expect(vista.value.chip).toBe('tema-chip');
      expect(vista.value.foco).toBe('tema-foco');
    }
  });

  it('usa el tema genérico para un visitante sin sesión', () => {
    const vista = useVistaTema();
    expect(vista.value.clave).toBe('invitado');
    expect(vista.value.cabecera).toContain('from-sky-700');
  });

  it('mantiene las clases de cooperativa aunque cambien los colores guardados', () => {
    const authStore = useAuthStore();
    authStore.user = {
      id: 'adm-1',
      email: 'cooperativa.demo@boleteria-demo.com',
      rol: RolUsuario.ADMIN,
      cooperativaId: 1,
    };
    const theme = useThemeStore();
    theme.activarCooperativa(1);
    const operacion = useOperacionStore();
    const vista = useVistaTema();

    operacion.actualizarCooperativa(1, {
      colorPrimario: '#ff0000',
      colorSecundario: '#00ff00',
    });

    expect(vista.value.cabecera).toBe('tema-cabecera');
    expect(theme.colorPrimario).toBe('#ff0000');
    expect(theme.colorSecundario).toBe('#00ff00');
  });
});
