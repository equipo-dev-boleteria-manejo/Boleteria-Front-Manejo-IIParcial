import { describe, expect, it } from 'vitest';
import ModalCrearFrecuencia from './ModalCrearFrecuencia.vue';
import { renderizar } from '../testing/renderizarSsr';

describe('ModalCrearFrecuencia', () => {
  it('cerrado: no renderiza el formulario', async () => {
    const { html, cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: false });

    expect(html).not.toContain('form-frecuencia');
    expect(cuerpo).not.toContain('form-frecuencia');
  });

  it('abierto: usa el modal base del sistema con el título y el formulario', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: true, cooperativaId: 1 });

    expect(cuerpo).toContain('Registrar nueva frecuencia');
    expect(cuerpo).toContain('max-w-2xl');
    expect(cuerpo).toContain('id="form-frecuencia"');
    for (const etiqueta of [
      'Origen (Provincia - Cantón)',
      'Destino (Provincia - Cantón)',
      'Hora de salida',
      'Código ANT',
      'Resolución / ANT',
      'Grupo operativo',
      'Costo base del pasaje',
    ]) {
      expect(cuerpo).toContain(etiqueta);
    }
    expect(cuerpo).toContain('type="time"');
    // E2: el código FR-001 se genera internamente y ya no se muestra en el formulario.
    expect(cuerpo).not.toContain('Código de frecuencia');
  });

  it('muestra los 7 días de operación marcados por defecto y el servicio directo', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: true, cooperativaId: 1 });

    expect(cuerpo).toContain('Días de operación');
    expect(cuerpo).toContain('Miércoles');
    expect(cuerpo).toContain('Sábado');
    expect(cuerpo.match(/type="checkbox"[^>]*value="/g)).toHaveLength(7);
    expect(cuerpo).toContain('Servicio directo');
  });

  it('con cooperativa en la sesión: la muestra en una tarjeta informativa y no la pide', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: true, cooperativaId: 4 });

    expect(cuerpo).toContain('Cooperativa asignada');
    expect(cuerpo).toContain('Cooperativa N.º 4');
    expect(cuerpo).toContain('Vinculación automática por sesión');
    expect(cuerpo).not.toContain('ID de la cooperativa');
  });

  it('sin cooperativa en la sesión: la pide en el formulario', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: true, cooperativaId: null });

    expect(cuerpo).toContain('ID de la cooperativa');
    expect(cuerpo).not.toContain('Cooperativa asignada');
  });

  it('estado de error: muestra el mensaje dentro del modal con el estilo del sistema', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, {
      modelValue: true,
      cooperativaId: 1,
      error: 'El identificador FR-1 ya existe para la cooperativa 1',
    });

    expect(cuerpo).toContain('role="alert"');
    expect(cuerpo).toContain('El identificador FR-1 ya existe');
  });

  it('pie con las acciones del sistema: cancelar y registrar', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: true, cooperativaId: 1 });

    expect(cuerpo).toContain('Cancelar');
    expect(cuerpo).toContain('Registrar frecuencia');
    expect(cuerpo).toMatch(/<button[^>]*form="form-frecuencia"/);
  });

  it('estado de carga: deshabilita los campos y los botones del pie', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: true, cooperativaId: 1, loading: true });

    expect(cuerpo).toContain('animate-spin');
    expect(cuerpo).toMatch(/<input(?=[^>]*id="frecuencia-origen")(?=[^>]*\bdisabled\b)[^>]*>/);
    expect(cuerpo).toMatch(/<button(?=[^>]*type="submit")(?=[^>]*\bdisabled\b)[^>]*>/);
  });

  it('usa combos buscadores Provincia - Cantón sin códigos internos', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, { modelValue: true, cooperativaId: 1 });

    expect(cuerpo.match(/id="frecuencia-origen"/g)).toHaveLength(1);
    expect(cuerpo.match(/id="frecuencia-destino"/g)).toHaveLength(1);
    expect(cuerpo).not.toMatch(/<select[^>]*id="frecuencia-(origen|destino|parada)"/);
    expect(cuerpo.match(/role="combobox"/g)).toHaveLength(2);
    expect(cuerpo).toContain('Escribe para buscar el origen (Tungurahua - Baños)');
    expect(cuerpo).toContain('Pichincha - Quito');
    expect(cuerpo).not.toContain('value="pichincha"');
    expect(cuerpo).toContain('sin códigos internos');
  });

  it('también usa el combo buscador para las paradas intermedias', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, {
      modelValue: true,
      cooperativaId: 1,
      frecuencia: {
        cooperativaId: 1,
        identificadorFrecuencia: 'FR-001',
        ciudadOrigen: 'Quito',
        ciudadDestino: 'Cuenca',
        horaSalida: '08:30',
        esDirecto: false,
        diasOperacion: ['Lunes'],
        resolucionAnt: 'RES-1',
        totalParadas: 0,
      },
    });

    expect(cuerpo.match(/role="combobox"/g)).toHaveLength(3);
    expect(cuerpo).toContain('id="frecuencia-parada"');
    expect(cuerpo).toContain('Busca una parada (Tungurahua - Baños)');
  });

  it('muestra nombre, orden y tiempo de las paradas cuando el servicio no es directo', async () => {
    const { cuerpo } = await renderizar(ModalCrearFrecuencia, {
      modelValue: true,
      cooperativaId: 1,
      frecuencia: {
        cooperativaId: 1,
        identificadorFrecuencia: 'FR-001',
        ciudadOrigen: 'Quito',
        ciudadDestino: 'Cuenca',
        horaSalida: '08:30',
        esDirecto: false,
        diasOperacion: ['Lunes'],
        codigoAnt: 'ANT-1',
        resolucionAnt: 'RES-1',
        totalParadas: 1,
        paradas: [{ ciudad: 'Pichincha - Latacunga', orden: 1, minutosDesdeOrigen: 120 }],
      },
    });

    expect(cuerpo).toContain('Paradas intermedias');
    expect(cuerpo).toContain('Pichincha - Latacunga');
    expect(cuerpo).toContain('Orden 1');
    expect(cuerpo).toContain('120 min');
  });
});
