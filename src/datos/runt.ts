import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { db } from '@/lib/supabase'

// Consulta del RUNT (por medio de Croma, en la Edge Function `consultar-runt`) y ficha guardada
// del vehículo. Cada consulta nueva gasta cupo: lo ya consultado se reutiliza.

export interface VehiculoRunt {
  placa: string
  encontrado: boolean
  consultado_en: string
  soat_vence: string | null
  soat_aseguradora: string | null
  soat_numero: string | null
  rtm_vence: string | null
  datos: {
    vehiculo?: Record<string, string | number | boolean>
    soat?: { numero: string | null; aseguradora: string | null; inicio: string | null; vence: string | null; estado: string | null }[]
    rtm?: { vence: string | null; centro: string | null; estado: string | null }[]
    rc?: { numero: string | null; aseguradora: string | null; vence: string | null; vigente: boolean }[]
    prendas?: { acreedor: string | null; fecha: string | null }[]
    limitaciones?: { tipo: string | null; entidad: string | null; fecha: string | null }[]
    tarjeta_operacion?: { empresa: string | null; modalidad: string | null; vence: string | null } | null
    blindaje?: { nivel: string | null } | null
  }
}

/** Qué pasó con el recordatorio de SOAT de la placa tras consultar. */
export interface Recordatorio {
  accion: 'creado' | 'actualizado' | 'ya_estaba' | 'ninguna'
  id?: number
  vence?: string
}

export const CLAVE_RUNT = ['runt'] as const

/** Fichas guardadas de esas placas. Sin la migración (u otro error) devuelve vacío: lo demás sigue igual. */
export async function listarRunt(placas: string[]): Promise<VehiculoRunt[]> {
  const todas: VehiculoRunt[] = []
  for (let i = 0; i < placas.length; i += 100) {
    const { data, error } = await db
      .from('vehiculos_runt')
      .select('placa, encontrado, consultado_en, soat_vence, soat_aseguradora, soat_numero, rtm_vence, datos')
      .in('placa', placas.slice(i, i + 100))
    if (error) return []
    todas.push(...((data ?? []) as unknown as VehiculoRunt[]))
  }
  return todas
}

export function useRunt(placas: string[]) {
  return useQuery({
    queryKey: [...CLAVE_RUNT, 'fichas', [...placas].sort().join(',')],
    queryFn: () => listarRunt(placas),
    enabled: placas.length > 0,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

/** Consultas que cuentan para el cupo en lo que va del mes (null si no se puede saber). */
export function useConsultasRuntMes(activo = true) {
  return useQuery({
    queryKey: [...CLAVE_RUNT, 'mes'],
    queryFn: async () => {
      const n = new Date()
      const desde = new Date(n.getFullYear(), n.getMonth(), 1).toISOString()
      const { count, error } = await db.from('runt_consultas').select('id', { count: 'exact', head: true }).gte('fcreado', desde).neq('estado', 'E')
      return error ? null : (count ?? 0)
    },
    enabled: activo,
    staleTime: 30_000,
  })
}

export async function consultarRunt(
  polizaId: number,
  placa: string,
  /** Documento de otro propietario, cuando el vehículo no está a nombre del cliente. */
  propietario?: { tipo: string; numero: string },
  /** Consulta pedida a mano: no se queda con lo guardado salvo que sea de hace pocos minutos. */
  forzar = false,
): Promise<{ registro: VehiculoRunt; guardado: boolean; recordatorio?: Recordatorio | null }> {
  const { data, error } = await db.functions.invoke('consultar-runt', { body: { polizaId, placa, ...(propietario ? { propietario } : {}), ...(forzar ? { forzar: true } : {}) } })
  if (error) {
    const ctx = (error as { context?: Response }).context
    let mensaje: string | undefined
    try {
      mensaje = (await ctx?.json())?.error
    } catch {
      /* sin JSON */
    }
    // El código HTTP sirve para saber si tiene sentido seguir con las demás.
    throw Object.assign(new Error(mensaje ?? 'No se pudo conectar con la consulta del RUNT. Revise que la función esté desplegada.'), { estado: ctx?.status })
  }
  return data as { registro: VehiculoRunt; guardado: boolean; recordatorio?: Recordatorio | null }
}
