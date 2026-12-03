import { placasDePoliza } from '@/lib/placa'
import type { VehiculoRunt } from './runt'
import { aFecha, fmtFecha } from '@/lib/fechas'
import { SOAT_RTM } from '@/lib/novedades'

/** En una colectiva grande no se consulta todo solo: para eso está la pantalla de SOAT. */
export const MAXIMO_PLACAS_AL_GUARDAR = 3

export interface PolizaGuardada {
  ramo: string | null | undefined
  producto: string | null | undefined
  bien: string | null | undefined
  obs: string | null | undefined
}

/** Las placas que se consultan solas al guardar; vacío si la póliza no es de vehículo. */
export function placasAlGuardar(p: PolizaGuardada): { placas: string[]; sobran: number } {
  const t = `${p.ramo ?? ''} ${p.producto ?? ''}`.toUpperCase()
  if (!/LIVIANOS|PESADOS|AUTOM|MOTO/.test(t) || /SOAT|RECORDATORIO/.test(t)) return { placas: [], sobran: 0 }
  const todas = placasDePoliza(p.bien, p.obs)
  return { placas: todas.slice(0, MAXIMO_PLACAS_AL_GUARDAR), sobran: Math.max(0, todas.length - MAXIMO_PLACAS_AL_GUARDAR) }
}

export type RespuestaAutomatica = { omitida: 'soat_vigente'; soatVence: string } | { omitida: 'no_vehiculo' } | { omitida?: undefined; registro: VehiculoRunt }

/** El aviso que ve quien guardó la póliza; null si no hay nada que decir. */
export function avisoRunt(placa: string, r: RespuestaAutomatica, hoy: Date): { tono: 'success' | 'warning' | 'info'; texto: string; detalle?: string } | null {
  if (r.omitida === 'no_vehiculo') return null
  if (r.omitida === 'soat_vigente') return { tono: 'info', texto: `${placa}: tiene SOAT vigente hasta el ${fmtFecha(aFecha(r.soatVence))}.`, detalle: 'No se consultó el RUNT.' }
  const f = r.registro
  if (!f.encontrado) return { tono: 'warning', texto: `${placa}: el RUNT no lo encontró con el documento del cliente.`, detalle: 'Revise la placa o si está a nombre de otra persona (pantalla SOAT).' }
  const v = f.datos.vehiculo ?? {}
  const vehiculo = [v.brand, v.line, v.model_year].filter(Boolean).join(' ')
  const alertas = [f.datos.prendas?.length ? 'tiene prenda' : '', f.datos.limitaciones?.length ? 'tiene limitaciones a la propiedad' : ''].filter(Boolean).join(' y ')
  const rtm = SOAT_RTM && f.rtm_vence ? `RTM ${aFecha(f.rtm_vence)! < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) ? 'vencida desde' : 'vence'} el ${fmtFecha(aFecha(f.rtm_vence))}${f.soat_vence ? `; próximo a vencer: ${f.rtm_vence < f.soat_vence ? 'RTM' : 'SOAT'}` : ''}` : ''
  const detalle = [rtm, vehiculo, alertas ? `Ojo: ${alertas}.` : ''].filter(Boolean).join('. ') || undefined
  if (!f.soat_vence) return { tono: 'warning', texto: `${placa}: el RUNT no muestra SOAT.`, detalle }
  const vence = aFecha(f.soat_vence)!
  const vencido = vence < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  return { tono: vencido ? 'warning' : 'success', texto: `${placa}: SOAT ${vencido ? 'vencido desde' : 'vence'} el ${fmtFecha(vence)}${f.soat_aseguradora ? ` (${f.soat_aseguradora})` : ''}.`, detalle }
}
