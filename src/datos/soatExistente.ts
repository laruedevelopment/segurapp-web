import { db } from '@/lib/supabase'
import { aISO, hoy } from '@/lib/fechas'
import { placasDePoliza } from '@/lib/placa'
import { esRegistroSoat, soatDelMismoCiclo, type SoatRegistrado } from './soatRtmLogica'

/** Otro SOAT de la misma placa y ciclo, si el que se va a guardar es un SOAT. Con error no estorba: devuelve nada. */
export async function buscarSoatDelCiclo(p: { ramo: string | null | undefined; producto: string | null | undefined; bien: string; fin: Date | null | undefined }): Promise<SoatRegistrado | undefined> {
  if (!esRegistroSoat(p.ramo, p.producto)) return undefined
  const placas = placasDePoliza(p.bien).slice(0, 3)
  const encontrados: SoatRegistrado[] = []
  for (const placa of placas) {
    const { data, error } = await db
      .from('vw_polizas_busqueda')
      .select('id, bien_asegurado, obs_poliza, nombre_cliente, ffin_poliza')
      .or('nombre_ramo.eq.SOAT,nombre_prod.ilike.*SOAT*')
      .neq('estado_poliza_id', 'A')
      // La placa puede estar escrita con espacio o guion.
      .ilike('bien_asegurado', `%${placa.slice(0, 3)}%${placa.slice(3)}%`)
      .order('ffin_poliza', { ascending: false })
      .limit(10)
    if (error) return undefined
    encontrados.push(...((data ?? []) as unknown as SoatRegistrado[]))
  }
  return soatDelMismoCiclo(encontrados, placas, aISO(p.fin), aISO(hoy())!)
}
