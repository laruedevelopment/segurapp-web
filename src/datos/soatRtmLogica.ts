import { placasDeSoat } from './soatLogica'
import { textoDias } from './vencimientosLogica'
import { REC_VACIOS } from '@/lib/novedades'

// SOAT y revisión técnico-mecánica (RTM) de un vehículo: cuál vence primero, y recordatorios de SOAT.

export type Documento = 'SOAT' | 'RTM'

export interface Proximo {
  que: Documento
  vence: string
  dias: number
}

/** Lo primero que vence (o venció) entre los dos; null si no se tiene ninguna fecha. Sin dato no alarma. */
export function proximoVencimiento(soat: { vence: string | null; dias: number | null }, rtm: { vence: string | null; dias: number | null }): Proximo | null {
  const lista: Proximo[] = []
  if (soat.vence && soat.dias != null) lista.push({ que: 'SOAT', vence: soat.vence, dias: soat.dias })
  if (rtm.vence && rtm.dias != null) lista.push({ que: 'RTM', vence: rtm.vence, dias: rtm.dias })
  return lista.sort((a, b) => a.dias - b.dias)[0] ?? null
}

export const textoRtm = (dias: number) => `RTM: ${textoDias(dias)}`

const ES_SOAT = /SOAT/i

/** ¿Es un registro de SOAT o su recordatorio? */
export const esRegistroSoat = (ramo: string | null | undefined, producto: string | null | undefined) => ES_SOAT.test(`${ramo ?? ''} ${producto ?? ''}`)

/** Recordatorio sin número ni prima: no es una venta, no debe contar en las cifras. */
export function esRecordatorioVacio(p: { nombre_ramo: string | null; nombre_prod: string | null; nro_poliza: string | null; prima_poliza: number | null }): boolean {
  const marcado = /SOAT|RECORDATORIO/i.test(`${p.nombre_ramo ?? ''} ${p.nombre_prod ?? ''}`) || (REC_VACIOS && /^\s*REC\b/i.test(p.nombre_prod ?? ''))
  return marcado && !p.nro_poliza?.trim() && !Number(p.prima_poliza ?? 0)
}

/** Recordatorio vacío cuyo fin de vigencia ya pasó: no sirve para seguimiento, solo estorba en la lista. */
export function esRecordatorioVencido(
  p: { nombre_ramo: string | null; nombre_prod: string | null; nro_poliza: string | null; prima_poliza: number | null; ffin_poliza: string | null },
  hoyISO: string,
): boolean {
  return esRecordatorioVacio(p) && !!p.ffin_poliza && p.ffin_poliza.slice(0, 10) < hoyISO
}

export interface SoatRegistrado {
  id: number
  bien_asegurado: string | null
  obs_poliza?: string | null
  nombre_cliente: string | null
  ffin_poliza: string | null
}

/**
 * Al registrar un SOAT: otro registro de la misma placa para el mismo ciclo (vence hasta 30 días
 * antes del nuevo o después). El de la renovación siguiente no cuenta.
 */
export function soatDelMismoCiclo<T extends SoatRegistrado>(existentes: T[], placas: string[], finNuevo: string | null, hoyIso: string): T | undefined {
  const ref = finNuevo ?? hoyIso
  const [a, m, d] = ref.slice(0, 10).split('-').map(Number)
  const limite = new Date(Date.UTC(a, m - 1, d - 30)).toISOString().slice(0, 10)
  return existentes.find((e) => !!e.ffin_poliza && e.ffin_poliza.slice(0, 10) >= limite && placasDeSoat(e.bien_asegurado, e.obs_poliza).some((p) => placas.includes(p)))
}
