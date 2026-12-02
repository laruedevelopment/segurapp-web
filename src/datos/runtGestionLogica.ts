import type { FilaSoat } from './soatLogica'

// Qué se hizo con un vehículo en SOAT: descartarlo, o recordar el documento de otro propietario.
// Va por placa y cliente: si otro cliente asegura después la misma placa, empieza de cero.

export const MOTIVOS = {
  VENDIDO: 'El cliente vendió el vehículo',
  OTRO_SOAT: 'El SOAT lo compra por otro lado',
  NO_ASEGURADO: 'Ya no se asegura con nosotros',
  OTRO: 'Otro motivo',
} as const
export type Motivo = keyof typeof MOTIVOS

export interface GestionRunt {
  placa: string
  cliente_id: number
  descartado: boolean
  motivo: Motivo | null
  nota: string | null
  tipo_documento: string | null
  documento: string | null
  fecha: string
}

const clave = (placa: string, clienteId: number | null) => `${placa}|${clienteId}`

/** La gestión de cada fila, si tiene. */
export function gestionDeFilas(gestiones: GestionRunt[]) {
  const mapa = new Map(gestiones.map((g) => [clave(g.placa, g.cliente_id), g]))
  return (f: FilaSoat) => mapa.get(clave(f.placa, f.vehiculo.clienteId))
}

/** Separa los vehículos que siguen en la lista de los que se descartaron. */
export function separarDescartados(filas: FilaSoat[], gestiones: GestionRunt[]) {
  const de = gestionDeFilas(gestiones)
  const activas: FilaSoat[] = []
  const descartadas: FilaSoat[] = []
  for (const f of filas) (de(f)?.descartado ? descartadas : activas).push(f)
  return { activas, descartadas }
}

/** Los que ya se consultaron y el RUNT no encontró. */
export const noEncontrados = (filas: FilaSoat[], fichas: Map<string, { encontrado: boolean }>) =>
  filas.filter((f) => fichas.get(f.placa)?.encontrado === false)
