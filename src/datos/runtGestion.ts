import { useQuery } from '@tanstack/react-query'
import { db } from '@/lib/supabase'
import { CLAVE_RUNT } from './runt'
import type { GestionRunt, Motivo } from './runtGestionLogica'

/** Lo decidido sobre esas placas. Sin la migración (u otro error) devuelve vacío: lo demás sigue igual. */
export async function listarGestion(placas: string[]): Promise<GestionRunt[]> {
  const todas: GestionRunt[] = []
  for (let i = 0; i < placas.length; i += 100) {
    const { data, error } = await db
      .from('runt_gestion')
      .select('placa, cliente_id, descartado, motivo, nota, tipo_documento, documento, fecha')
      .in('placa', placas.slice(i, i + 100))
    if (error) return []
    todas.push(...((data ?? []) as unknown as GestionRunt[]))
  }
  return todas
}

export function useGestionRunt(placas: string[]) {
  return useQuery({
    queryKey: [...CLAVE_RUNT, 'gestion', [...placas].sort().join(',')],
    queryFn: () => listarGestion(placas),
    enabled: placas.length > 0,
    staleTime: 60_000,
  })
}

/** Descartar (con motivo) o restaurar un vehículo. No toca la póliza ni borra nada. */
export async function marcarDescarte(d: { placa: string; clienteId: number; descartado: boolean; motivo: Motivo | null; nota: string | null; usuarioId: number }) {
  const { error } = await db.from('runt_gestion').upsert(
    { placa: d.placa, cliente_id: d.clienteId, descartado: d.descartado, motivo: d.motivo, nota: d.nota, usuario_id: d.usuarioId, fecha: new Date().toISOString() },
    { onConflict: 'placa,cliente_id' },
  )
  if (error) throw error
}
