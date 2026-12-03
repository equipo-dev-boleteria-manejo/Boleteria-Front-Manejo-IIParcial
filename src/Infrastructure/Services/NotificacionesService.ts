import { supabase } from '../Api/supabaseClient'

export type TipoNotificacion = 'compra' | 'pago' | 'perfil' | 'sistema' | 'recordatorio'

export interface NotificacionRow {
  Id: string
  UsuarioId: string
  Titulo: string
  Mensaje: string
  Tipo: TipoNotificacion
  Leida: boolean
  Ruta: string | null
  Fecha: string
}

export interface NotificacionDto {
  id: string
  titulo: string
  mensaje: string
  tipo: TipoNotificacion
  fecha: string
  leida: boolean
  ruta?: string
}

export interface NuevaNotificacionDto {
  titulo: string
  mensaje: string
  tipo?: TipoNotificacion
  ruta?: string
  fecha?: string
}

function mapRow(row: NotificacionRow): NotificacionDto {
  return {
    id: row.Id,
    titulo: row.Titulo,
    mensaje: row.Mensaje,
    tipo: row.Tipo,
    fecha: row.Fecha,
    leida: Boolean(row.Leida),
    ruta: row.Ruta ?? undefined,
  }
}

export class NotificacionesService {
  async listar(usuarioId: string): Promise<NotificacionDto[]> {
    const { data, error } = await supabase
      .from('Notificaciones')
      .select('Id,UsuarioId,Titulo,Mensaje,Tipo,Leida,Ruta,Fecha')
      .eq('UsuarioId', usuarioId)
      .order('Fecha', { ascending: false })

    if (error) throw error
    return (data as NotificacionRow[] | null ?? []).map(mapRow)
  }

  async crear(usuarioId: string, data: NuevaNotificacionDto): Promise<NotificacionDto> {
    const payload = {
      UsuarioId: usuarioId,
      Titulo: data.titulo,
      Mensaje: data.mensaje,
      Tipo: data.tipo ?? 'sistema',
      Leida: false,
      Ruta: data.ruta ?? null,
      Fecha: data.fecha ?? new Date().toISOString(),
    }

    const { data: row, error } = await supabase
      .from('Notificaciones')
      .insert(payload)
      .select('Id,UsuarioId,Titulo,Mensaje,Tipo,Leida,Ruta,Fecha')
      .single()

    if (error) throw error
    return mapRow(row as NotificacionRow)
  }

  async marcarLeida(usuarioId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('Notificaciones')
      .update({ Leida: true })
      .eq('Id', id)
      .eq('UsuarioId', usuarioId)
    if (error) throw error
  }

  async marcarTodas(usuarioId: string): Promise<void> {
    const { error } = await supabase
      .from('Notificaciones')
      .update({ Leida: true })
      .eq('UsuarioId', usuarioId)
      .eq('Leida', false)
    if (error) throw error
  }

  async eliminar(usuarioId: string, id: string): Promise<void> {
    const { error } = await supabase
      .from('Notificaciones')
      .delete()
      .eq('Id', id)
      .eq('UsuarioId', usuarioId)
    if (error) throw error
  }

  async limpiar(usuarioId: string): Promise<void> {
    const { error } = await supabase
      .from('Notificaciones')
      .delete()
      .eq('UsuarioId', usuarioId)
    if (error) throw error
  }
}

export const notificacionesService = new NotificacionesService()