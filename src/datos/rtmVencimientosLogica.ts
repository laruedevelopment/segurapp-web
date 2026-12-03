import type { FilaSoat } from './soatLogica'
import type { Vencimiento } from './vencimientos'

// Las revisiones técnico-mecánicas (RTM) que vencen, mostradas junto a los vencimientos de pólizas.
// No son registros de Pólizas: salen de lo ya consultado en el RUNT y no llevan seguimiento.

export const RAMO_RTM = 'TÉCNICO-MECÁNICA'

/** Los vehículos cuya RTM vence dentro del rango (fechas AAAA-MM-DD), como filas de vencimientos. */
export function filasRtm(vehiculos: FilaSoat[], desde: string, hasta: string): Vencimiento[] {
  return vehiculos
    .filter((f) => !!f.rtmVence && f.rtmDias != null && f.rtmVence.slice(0, 10) >= desde && f.rtmVence.slice(0, 10) <= hasta)
    .map((f) => ({
      rtm: true,
      polizaId: f.vehiculo.id,
      nroPoliza: null,
      clienteId: f.vehiculo.clienteId,
      nombreCliente: f.vehiculo.nombreCliente,
      telCliente: f.vehiculo.tel,
      correoCliente: null,
      nombreAseg: null,
      nombreAsesor: f.vehiculo.asesor,
      nombreRamo: RAMO_RTM,
      nombreProd: 'Revisión técnico-mecánica',
      bien: f.placa,
      anexos: 0,
      prima: 0,
      valor: 0,
      vence: f.rtmVence!.slice(0, 10),
      dias: f.rtmDias!,
      estado: 'P' as const,
      renovadaAuto: false,
      nota: null,
      proximoContacto: null,
      actualizado: null,
    }))
}

/** Identificador de una fila: la de RTM comparte póliza con otras, así que va por placa. */
export const claveVencimiento = (v: Pick<Vencimiento, 'rtm' | 'polizaId' | 'bien'>) => (v.rtm ? `rtm-${v.bien}` : String(v.polizaId))

/** Pólizas y RTM juntas, por fecha de vencimiento. */
export const juntarPorFecha = (polizas: Vencimiento[], rtm: Vencimiento[]) => (rtm.length ? [...polizas, ...rtm].sort((a, b) => a.vence.localeCompare(b.vence)) : polizas)
