/**
 * SupabaseVentasRepository.ts - Implementación de IVentaRepository con Supabase
 * Alineado estrictamente con la tabla "Ventas" del esquema oficial.
 */

import { supabase } from '../Api/supabaseClient';
import { Venta } from '../../Domain/Entities/Venta';
import type { VentaHistorial } from '../../Domain/Entities/VentaHistorial';
import { EstadoVenta, MetodoPago } from '../../Domain/Constants/EstadosSistema';
import type {
  IVentaRepository,
  VentaPayload,
} from '../../Domain/Repositories/IVentaRepository';
import type { IVentaHistorialRepository } from '../../Domain/Repositories/IVentaHistorialRepository';
import {
  VentaException,
  VentaNoEncontradaException,
  VentaInvalidaException,
} from '../../Domain/Exceptions/VentaException';

interface VentaRow {
  Id: number;
  UsuarioVendedorId: string | null;
  RutaId: number;
  CiudadOrigenVenta: string;
  CiudadDestinoVenta: string;
  Total: number;
  Estado: string;
  MetodoPago: string;
  ComprobanteUrl: string | null;
  StripePaymentIntentId: string | null;
  AprobadoPorId: string | null;
  FechaVenta: string | null;
}

interface UsuarioVendedorRow {
  Id: string;
  Nombres: string | null;
  Apellidos: string | null;
  Cedula: string | null;
  CooperativaId: number | null;
}

interface BoletoHistorialRow {
  Id: number;
  VentaId: number;
  AsientoId: number;
  CedulaPasajero: string | null;
  NombresPasajero: string | null;
  ApellidosPasajero: string | null;
  CodigoQr: string | null;
  CodigoBarras: string | null;
  Estado: string;
}

export class SupabaseVentasRepository
  implements IVentaRepository, IVentaHistorialRepository
{
  private readonly TABLA_VENTAS = 'Ventas';
  private readonly BUCKET_COMPROBANTES = 'comprobantes';

  async crearVenta(venta: Venta | VentaPayload): Promise<number> {
    const esEntidad = venta instanceof Venta;

    if (esEntidad && !venta.esValida()) {
      throw new VentaInvalidaException('La venta a registrar contiene datos inválidos.');
    }

    const payload = {
      UsuarioVendedorId: esEntidad
        ? (venta.usuarioVendedorId ?? null)
        : (venta.UsuarioVendedorId ?? null),
      RutaId: esEntidad ? venta.rutaId : venta.RutaId,
      CiudadOrigenVenta: esEntidad
        ? venta.ciudadOrigenVenta
        : venta.CiudadOrigenVenta,
      CiudadDestinoVenta: esEntidad
        ? venta.ciudadDestinoVenta
        : venta.CiudadDestinoVenta,
      Total: esEntidad ? venta.total : venta.Total,
      Estado: esEntidad ? venta.estado : (venta.Estado ?? EstadoVenta.PENDIENTE),
      MetodoPago: esEntidad ? venta.metodoPago : venta.MetodoPago,
      ComprobanteUrl: esEntidad
        ? (venta.comprobanteUrl ?? null)
        : (venta.ComprobanteUrl ?? null),
      StripePaymentIntentId: esEntidad
        ? (venta.stripePaymentIntentId ?? null)
        : (venta.StripePaymentIntentId ?? null),
      AprobadoPorId: esEntidad
        ? (venta.aprobadoPorId ?? null)
        : (venta.AprobadoPorId ?? null),
    };

    const { data, error } = await supabase
      .from(this.TABLA_VENTAS)
      .insert(payload)
      .select('Id')
      .single();

    if (error) {
      throw new VentaException(`Error al crear la venta en base de datos: ${error.message}`);
    }

    return (data as { Id: number }).Id;
  }

  async cancelarVenta(ventaId: number): Promise<void> {
    const { error } = await supabase
      .from(this.TABLA_VENTAS)
      .update({ Estado: EstadoVenta.CANCELADA })
      .eq('Id', ventaId);

    if (error) {
      throw new VentaException(`Error al cancelar la venta ${ventaId}: ${error.message}`);
    }
  }

  async obtenerVentaPorId(ventaId: number): Promise<Venta | null> {
    const { data, error } = await supabase
      .from(this.TABLA_VENTAS)
      .select('*')
      .eq('Id', ventaId)
      .maybeSingle();

    if (error) {
      throw new VentaException(`Error al consultar la venta ${ventaId}: ${error.message}`);
    }

    if (!data) return null;
    return this.mapRowToEntity(data as VentaRow);
  }

  async obtenerVentasPendientes(): Promise<Venta[]> {
    const { data, error } = await supabase
      .from(this.TABLA_VENTAS)
      .select('*')
      .eq('Estado', EstadoVenta.PENDIENTE)
      .order('FechaVenta', { ascending: false });

    if (error) {
      throw new VentaException(`Error al listar ventas pendientes: ${error.message}`);
    }

    return (data as VentaRow[]).map((row) => this.mapRowToEntity(row));
  }

  async obtenerVentasPorRuta(rutaId: number): Promise<Venta[]> {
    const { data, error } = await supabase
      .from(this.TABLA_VENTAS)
      .select('*')
      .eq('RutaId', rutaId)
      .order('FechaVenta', { ascending: false });

    if (error) {
      throw new VentaException(`Error al listar ventas de la ruta ${rutaId}: ${error.message}`);
    }

    return (data as VentaRow[]).map((row) => this.mapRowToEntity(row));
  }

  /**
   * Historial completo de ventas para el panel del oficinista. Se obtienen las
   * ventas, los datos del vendedor y los boletos emitidos para poder filtrar
   * también por cédula, pasajero o código de boleto.
   */
  async listarHistorial(cooperativaId?: number | null): Promise<VentaHistorial[]> {
    const { data: ventasData, error: errorVentas } = await supabase
      .from(this.TABLA_VENTAS)
      .select('*')
      .order('FechaVenta', { ascending: false })
      .limit(500);

    if (errorVentas) {
      throw new VentaException(`Error al listar el historial de ventas: ${errorVentas.message}`);
    }

    let ventas = (ventasData ?? []) as VentaRow[];
    const vendedorIds = Array.from(
      new Set(
        ventas
          .map((venta) => venta.UsuarioVendedorId)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    let usuarios: UsuarioVendedorRow[] = [];
    if (vendedorIds.length) {
      const { data: usuariosData, error: errorUsuarios } = await supabase
        .from('Usuarios')
        .select('Id,Nombres,Apellidos,Cedula,CooperativaId')
        .in('Id', vendedorIds);

      if (errorUsuarios) {
        throw new VentaException(
          `Error al listar los vendedores del historial: ${errorUsuarios.message}`,
        );
      }
      usuarios = (usuariosData ?? []) as UsuarioVendedorRow[];
    }

    if (typeof cooperativaId === 'number' && cooperativaId > 0) {
      const permitidos = new Set(
        usuarios
          .filter((usuario) => usuario.CooperativaId === cooperativaId)
          .map((usuario) => String(usuario.Id)),
      );
      ventas = ventas.filter(
        (venta) => venta.UsuarioVendedorId && permitidos.has(String(venta.UsuarioVendedorId)),
      );
    }

    if (!ventas.length) return [];

    const { data: boletosData, error: errorBoletos } = await supabase
      .from('Boletos')
      .select('*')
      .in(
        'VentaId',
        ventas.map((venta) => venta.Id),
      )
      .order('Id', { ascending: true });

    if (errorBoletos) {
      throw new VentaException(
        `Error al listar los boletos del historial: ${errorBoletos.message}`,
      );
    }

    const boletosPorVenta = new Map<number, BoletoHistorialRow[]>();
    ((boletosData ?? []) as BoletoHistorialRow[]).forEach((boleto) => {
      const lista = boletosPorVenta.get(boleto.VentaId) ?? [];
      lista.push(boleto);
      boletosPorVenta.set(boleto.VentaId, lista);
    });

    return ventas.map((venta) => {
      const usuario = usuarios.find(
        (item) => String(item.Id) === String(venta.UsuarioVendedorId),
      );
      const nombre = [usuario?.Nombres, usuario?.Apellidos]
        .filter(Boolean)
        .join(' ')
        .trim();
      const vendedorId = venta.UsuarioVendedorId;

      return {
        id: venta.Id,
        fecha: venta.FechaVenta,
        rutaId: venta.RutaId,
        origen: venta.CiudadOrigenVenta,
        destino: venta.CiudadDestinoVenta,
        total: Number(venta.Total ?? 0),
        estado: venta.Estado,
        metodoPago: venta.MetodoPago,
        vendedorId,
        vendedorNombre: nombre || (vendedorId ? `Vendedor ${vendedorId.slice(0, 8)}` : 'No registrado'),
        aprobadoPorId: venta.AprobadoPorId,
        pasajeros: (boletosPorVenta.get(venta.Id) ?? []).map((boleto) => ({
          boletoId: boleto.Id,
          asientoId: boleto.AsientoId,
          cedula: boleto.CedulaPasajero ?? '',
          nombres: boleto.NombresPasajero ?? '',
          apellidos: boleto.ApellidosPasajero ?? '',
          codigoQr: boleto.CodigoQr,
          codigoBarras: boleto.CodigoBarras,
          estado: boleto.Estado,
        })),
      };
    });
  }

  async aprobarVenta(
    ventaId: number,
    aprobadoPorId: string | null,
  ): Promise<void> {
    const { error } = await supabase
      .from(this.TABLA_VENTAS)
      .update({
        Estado: EstadoVenta.APROBADA_PAGO,
        AprobadoPorId: aprobadoPorId,
      })
      .eq('Id', ventaId);

    if (error) {
      throw new VentaException(`Error al aprobar la venta ${ventaId}: ${error.message}`);
    }
  }

  async confirmarVentaTarjeta(
    ventaId: number,
    stripePaymentIntentId: string,
    aprobadoPorId?: string | null,
  ): Promise<void> {
    const { error } = await supabase
      .from(this.TABLA_VENTAS)
      .update({
        Estado: EstadoVenta.APROBADA_PAGO,
        StripePaymentIntentId: stripePaymentIntentId,
        AprobadoPorId: aprobadoPorId ?? null,
      })
      .eq('Id', ventaId);

    if (error) {
      throw new VentaException(
        `Error al confirmar el pago con tarjeta de la venta ${ventaId}: ${error.message}`,
      );
    }
  }

  async rechazarVenta(
    ventaId: number,
    aprobadoPorId: string,
    _observacion?: string,
  ): Promise<void> {
    const { error } = await supabase
      .from(this.TABLA_VENTAS)
      .update({
        Estado: EstadoVenta.CANCELADA,
        AprobadoPorId: aprobadoPorId,
      })
      .eq('Id', ventaId);

    if (error) {
      throw new VentaException(`Error al rechazar la venta ${ventaId}: ${error.message}`);
    }
  }

  async migrarVentasARuta(oldRutaId: number, newRutaId: number): Promise<void> {
    const { error } = await supabase
      .from(this.TABLA_VENTAS)
      .update({ RutaId: newRutaId })
      .eq('RutaId', oldRutaId);

    if (error) {
      throw new VentaException(
        `Error al migrar ventas de la ruta ${oldRutaId} a ${newRutaId}: ${error.message}`,
      );
    }
  }

  async uploadComprobante(
    path: string,
    file: Blob | ArrayBuffer | Uint8Array,
    options?: { contentType?: string; upsert?: boolean },
  ): Promise<{ publicUrl: string }> {
    const { error: uploadError } = await supabase.storage
      .from(this.BUCKET_COMPROBANTES)
      .upload(path, file, options);

    if (uploadError) {
      throw new VentaException(`Error al subir comprobante: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from(this.BUCKET_COMPROBANTES)
      .getPublicUrl(path);

    return { publicUrl: data.publicUrl };
  }

  private mapRowToEntity(row: VentaRow): Venta {
    const venta = new Venta(
      row.RutaId,
      row.CiudadOrigenVenta,
      row.CiudadDestinoVenta,
      Number(row.Total),
      row.Estado as EstadoVenta,
      row.MetodoPago as MetodoPago,
    );
    venta.id = row.Id;
    venta.usuarioVendedorId = row.UsuarioVendedorId;
    venta.comprobanteUrl = row.ComprobanteUrl;
    venta.stripePaymentIntentId = row.StripePaymentIntentId;
    venta.aprobadoPorId = row.AprobadoPorId;
    if (row.FechaVenta) {
      venta.fechaVenta = new Date(row.FechaVenta);
    }
    return venta;
  }
}
