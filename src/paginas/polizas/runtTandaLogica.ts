// Consulta del RUNT en tanda: qué vehículos hace falta preguntar y cómo recorrerlos (sin React).

import type { VehiculoRunt } from '@/datos/runt'
import type { FilaSoat } from '@/datos/soatLogica'

/** Cuesta cada consulta en vivo de Croma. */
export const CREDITOS_POR_CONSULTA = 10

/**
 * Vehículos que vale la pena preguntar: sin SOAT, vencido o por vencer, y que no se hayan consultado
 * hace poco (encontrado: 7 días; no encontrado: 20 días), para no pagar dos veces.
 */
export function pendientesDeRunt(filas: FilaSoat[], fichas: ReadonlyMap<string, VehiculoRunt>, hoy: Date): FilaSoat[] {
  return filas.filter((f) => {
    if (f.estado === 'vigente') return false
    const r = fichas.get(f.placa)
    if (!r) return true
    const dias = (hoy.getTime() - new Date(r.consultado_en).getTime()) / 86_400_000
    return dias >= (r.encontrado ? 7 : 20)
  })
}

export interface AvanceTanda {
  total: number
  hechas: number
  encontrados: number
  noEncontrados: number
  fallidas: number
  /** Ya estaban consultadas: no gastaron cupo. */
  guardadas: number
  /** Por qué se detuvo antes de terminar (null si llegó al final o sigue). */
  motivo: string | null
}

export const avanceInicial = (total: number): AvanceTanda => ({ total, hechas: 0, encontrados: 0, noEncontrados: 0, fallidas: 0, guardadas: 0, motivo: null })

/** Errores que se repetirían en todas: no tiene sentido seguir. */
export const esErrorGeneral = (estado: number | undefined) => estado === 401 || estado === 402 || estado === 403 || estado === 429 || estado === 503

/** Consulta una por una. Se detiene si lo piden, ante un error general o tras 3 fallas seguidas. */
export async function ejecutarTanda<T>(
  items: T[],
  consultar: (item: T) => Promise<{ registro: { encontrado: boolean }; guardado: boolean }>,
  opciones: { alAvanzar: (a: AvanceTanda) => void; detener: () => boolean },
): Promise<AvanceTanda> {
  const a = avanceInicial(items.length)
  let seguidas = 0
  for (const item of items) {
    if (opciones.detener()) {
      a.motivo = 'Detenida por usted.'
      break
    }
    try {
      const r = await consultar(item)
      seguidas = 0
      if (r.guardado) a.guardadas++
      else if (r.registro.encontrado) a.encontrados++
      else a.noEncontrados++
      a.hechas++
    } catch (e) {
      const estado = (e as { estado?: number }).estado
      const mensaje = e instanceof Error ? e.message : 'No se pudo consultar.'
      if (esErrorGeneral(estado)) {
        a.motivo = mensaje
        break
      }
      a.fallidas++
      a.hechas++
      if (++seguidas >= 3) {
        a.motivo = `Tres consultas seguidas fallaron: ${mensaje}`
        break
      }
    }
    opciones.alAvanzar({ ...a })
  }
  opciones.alAvanzar({ ...a })
  return a
}
