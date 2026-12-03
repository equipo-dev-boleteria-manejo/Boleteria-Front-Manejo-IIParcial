import { describe, expect, it } from 'vitest';
import { esSuperAdmin } from './SuperAdmin';

describe('esSuperAdmin', () => {
  it('reconoce la cuenta demo del Administrador Principal', () => {
    expect(esSuperAdmin('admin.demo@boleteria-demo.com')).toBe(true);
    expect(esSuperAdmin(' ADMIN.DEMO@BOLETERIA-DEMO.COM ')).toBe(true);
  });

  it('conserva el correo base anterior', () => {
    expect(esSuperAdmin('admin@transporte.ec')).toBe(true);
  });

  it('no trata al usuario de cooperativa como superadmin', () => {
    expect(esSuperAdmin('cooperativa.demo@boleteria-demo.com')).toBe(false);
    expect(esSuperAdmin('oficinista.demo@boleteria-demo.com')).toBe(false);
    expect(esSuperAdmin(null)).toBe(false);
  });
});
