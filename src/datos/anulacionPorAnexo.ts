// Cuando una aseguradora anula una póliza para reemplazarla, expide un anexo con los mismos valores en
// negativo. Si en una vigencia las primas suman cero, toda esa vigencia quedó anulada. Una devolución
// parcial deja saldo, así que no cuenta.

import { claveGrupo } from './grupoPolizaLogica'

export interface FilaAnulable {
  id: number
  nro_poliza: string | null
  aseg_id: number | null
  ffin_poliza: string | null
  prima_poliza: number | null
  estado_poliza_id: string | null
}

/** Pesos de diferencia que se toleran por redondeos. */
const TOLERANCIA = 1000

/**
 * Filas (la original y sus anexos) que el anexo `idAnexo` deja anuladas; vacío si no anula por completo.
 * `filas` puede traer de más: solo cuentan las de la misma aseguradora, número base y fin de vigencia.
 */
export function filasQueAnula<T extends FilaAnulable>(idAnexo: number, filas: T[]): T[] {
  const anexo = filas.find((f) => f.id === idAnexo)
  if (!anexo || (anexo.prima_poliza ?? 0) >= 0) return []
  const grupo = claveGrupo(anexo.aseg_id, anexo.nro_poliza)
  const fin = anexo.ffin_poliza?.slice(0, 10)
  if (!grupo || !fin) return []
  const misma = filas.filter((f) => f.estado_poliza_id !== 'A' && claveGrupo(f.aseg_id, f.nro_poliza) === grupo && f.ffin_poliza?.slice(0, 10) === fin)
  if (misma.length < 2) return []
  const saldo = misma.reduce((s, f) => s + Number(f.prima_poliza ?? 0), 0)
  return Math.abs(saldo) <= TOLERANCIA ? misma : []
}
