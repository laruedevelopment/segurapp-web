import { estaCerrado, type EstadoSeguimiento } from './vencimientosLogica'

export type VistaContacto = 'porVencer' | 'vencidas' | 'llamar'

interface Fila {
  dias: number
  estado: EstadoSeguimiento
  proximoContacto: string | null
}

/**
 * A quién contactar: lo que vence primero, lo vencido hace menos, o las llamadas agendadas para
 * hoy o antes. En las dos primeras solo sale lo que aún está "Por recordar".
 */
export function paraContactar<T extends Fila>(filas: T[], vista: VistaContacto, hoyIso: string): T[] {
  if (vista === 'llamar') {
    return filas
      .filter((f) => !estaCerrado(f.estado) && !!f.proximoContacto && f.proximoContacto.slice(0, 10) <= hoyIso)
      .sort((a, b) => a.proximoContacto!.localeCompare(b.proximoContacto!))
  }
  const porVencer = vista === 'porVencer'
  return filas
    .filter((f) => f.estado === 'P' && (porVencer ? f.dias >= 0 : f.dias < 0))
    .sort((a, b) => (porVencer ? a.dias - b.dias : b.dias - a.dias))
}
