import { db } from '@/lib/supabase'
import type { PolizaLista } from '@/lib/tipos'
import { COLS_LISTA } from './polizas'
import { filtroRapido } from './busquedaRapidaLogica'

export type PolizaRapida = PolizaLista & { obs_poliza: string | null }

/** Pólizas que coinciden con la placa, el documento, el número o el nombre escritos (las más recientes primero). */
export async function buscarRapido(texto: string, signal?: AbortSignal): Promise<PolizaRapida[]> {
  let q = db.from('vw_polizas_busqueda').select(`${COLS_LISTA}, obs_poliza`).or(filtroRapido(texto)).order('ffin_poliza', { ascending: false }).limit(80)
  if (signal) q = q.abortSignal(signal)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as unknown as PolizaRapida[]
}
