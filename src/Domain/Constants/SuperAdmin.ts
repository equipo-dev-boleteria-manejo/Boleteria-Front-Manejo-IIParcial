/**
 * SuperAdmin.ts - Configuración canónica del Super Administrador del Sistema
 *
 * Regla de Dominio:
 * El usuario Super Administrador es un registro base e intocable.
 * Ninguna operación del sistema puede darlo de baja, desactivarlo ni revocarle su rol.
 */

import { RolUsuario } from './EstadosSistema';

export const SUPER_ADMIN_CONFIG = {
  // Cuenta demo del proyecto: Administrador Principal (Superadmin).
  EMAIL_PRIMARY: 'admin.demo@boleteria-demo.com',
  // Correo base anterior, se conserva para no romper instalaciones existentes.
  EMAIL_LEGACY: 'admin@transporte.ec',
  CEDULA: '1710034065',
  NOMBRES: 'Alicia',
  APELLIDOS: 'Admin Demo',
  ROL: RolUsuario.ADMIN,
} as const;

/**
 * Determina si un email corresponde al Super Administrador base.
 * El usuario de cooperativa (admin de una cooperativa) NO es superadmin.
 */
export function esSuperAdmin(email?: string | null): boolean {
  if (!email) return false;
  const valor = email.trim().toLowerCase();
  return (
    valor === SUPER_ADMIN_CONFIG.EMAIL_PRIMARY.toLowerCase() ||
    valor === SUPER_ADMIN_CONFIG.EMAIL_LEGACY.toLowerCase()
  );
}
