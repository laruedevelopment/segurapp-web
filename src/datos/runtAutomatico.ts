import type { QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/supabase'
import { CLAVE_RUNT } from './runt'
import { avisoRunt, placasAlGuardar, type PolizaGuardada, type RespuestaAutomatica } from './runtAutomaticoLogica'
import { CLAVE_SOAT } from './soat'

/**
 * Tras guardar una póliza nueva de vehículo, consulta el RUNT de sus placas (el servidor no gasta
 * cupo si ya hay un SOAT vigente) y avisa en qué quedó. Nunca lanza errores: la póliza ya quedó.
 */
export async function consultarRuntAlGuardar(qc: QueryClient, polizaId: number, poliza: PolizaGuardada) {
  const { placas, sobran } = placasAlGuardar(poliza)
  if (placas.length === 0) return
  for (const placa of placas) {
    const id = toast.loading(`${placa}: revisando el SOAT en el RUNT…`)
    try {
      const { data, error } = await db.functions.invoke('consultar-runt', { body: { polizaId, placa, automatica: true } })
      if (error) {
        const ctx = (error as { context?: Response }).context
        const cuerpo = (await ctx?.json().catch(() => null)) as { error?: string } | null
        throw new Error(cuerpo?.error ?? 'No se pudo conectar con la consulta del RUNT.')
      }
      const aviso = avisoRunt(placa, data as RespuestaAutomatica, new Date())
      if (!aviso) toast.dismiss(id)
      else toast[aviso.tono](aviso.texto, { id, description: aviso.detalle, duration: 12_000 })
    } catch (e) {
      toast.warning(`${placa}: la póliza quedó guardada, pero no se pudo revisar el RUNT.`, { id, description: e instanceof Error ? e.message : undefined, duration: 12_000 })
    }
  }
  if (sobran > 0) toast.info(`Quedan ${sobran} placas de esta póliza por consultar en la pantalla de SOAT.`)
  void qc.invalidateQueries({ queryKey: CLAVE_RUNT })
  void qc.invalidateQueries({ queryKey: CLAVE_SOAT })
}
