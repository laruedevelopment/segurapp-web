// Recordatorios y SOAT que quedaron registrados varias veces: se muestran una sola vez.
// No borra nada: solo decide qué filas son "la misma".

import { extraerPlacas } from '@/lib/placa'

export interface FilaRecordatorio {
  id: number
  clienteId: number | null
  ramo: string | null
  producto: string | null
  bien: string | null
  obs?: string | null
  /** Fin de vigencia, AAAA-MM-DD (puede traer hora). */
  vence: string | null
}

const limpio = (s: string | null | undefined) => (s ?? '').toUpperCase().replace(/[^A-Z0-9Ñ]+/g, '')

/**
 * Clave de repetido, o null si la fila no se agrupa (no es SOAT ni recordatorio, o no hay con qué
 * compararla). SOAT: misma placa y mismo vencimiento. Otro recordatorio: mismo cliente, producto,
 * bien y vencimiento.
 */
export function claveRepetido(f: FilaRecordatorio): string | null {
  const texto = `${f.ramo ?? ''} ${f.producto ?? ''}`.toUpperCase()
  const soat = /\bSOAT\b/.test(texto)
  if (!soat && !texto.includes('RECORDATORIO')) return null
  const vence = (f.vence ?? '').slice(0, 10)
  if (!vence) return null
  const placas = extraerPlacas(f.bien)
  const lista = placas.length ? placas : extraerPlacas(f.obs)
  if (soat && lista.length) return `soat|${[...lista].sort().join('+')}|${vence}`
  const bien = limpio(f.bien)
  if (!bien || f.clienteId == null) return null
  return `${soat ? 'soat' : limpio(f.producto)}|${f.clienteId}|${bien}|${vence}`
}

/**
 * Deja una fila por cada grupo repetido (la de mayor [peso]; en empate, la primera que llegó) y dice
 * cuántas más había. Se conserva el orden original.
 */
export function quitarRepetidos<T>(filas: T[], de: (f: T) => FilaRecordatorio, peso: (f: T) => number): { fila: T; repetidas: number }[] {
  const grupos = new Map<string, { fila: T; repetidas: number; peso: number }>()
  const salida: { fila: T; repetidas: number; peso: number }[] = []
  for (const f of filas) {
    const k = claveRepetido(de(f))
    const g = k ? grupos.get(k) : undefined
    if (g) {
      g.repetidas++
      const p = peso(f)
      if (p > g.peso) {
        g.fila = f
        g.peso = p
      }
      continue
    }
    const nuevo = { fila: f, repetidas: 0, peso: peso(f) }
    if (k) grupos.set(k, nuevo)
    salida.push(nuevo)
  }
  return salida.map(({ fila, repetidas }) => ({ fila, repetidas }))
}
