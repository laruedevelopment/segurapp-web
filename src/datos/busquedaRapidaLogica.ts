// Búsqueda rápida del Inicio: encontrar las pólizas de un cliente por placa, documento o nombre, y
// armar lo que el asesor le reenvía (la línea de emergencia de la aseguradora).

import { ilikeContiene, normalizarAlfanumerico, valorFiltro } from '@/lib/filtros'
import { extraerPlaca } from '@/lib/placa'
import type { Aseguradora } from '@/lib/tipos'

export const MINIMO_BUSQUEDA = 3

/** Texto de búsqueda utilizable, o null si es muy corto. */
export function textoDeBusqueda(t: string): string | null {
  const s = t.replace(/\s+/g, ' ').trim()
  return normalizarAlfanumerico(s).length >= MINIMO_BUSQUEDA ? s : null
}

/**
 * Filtro `.or(...)` de PostgREST sobre la vista de pólizas: placa (en el bien asegurado o en las
 * observaciones de las colectivas), documento, número de póliza y nombre (todas las palabras, en cualquier orden).
 */
export function filtroRapido(texto: string): string {
  const t = texto.trim()
  const alfa = normalizarAlfanumerico(t)
  const partes: string[] = []
  const placa = extraerPlaca(t)
  if (placa && alfa === placa) partes.push(ilikeContiene('bien_asegurado', placa), ilikeContiene('obs_poliza', placa))
  else partes.push(ilikeContiene('bien_asegurado', t), ilikeContiene('obs_poliza', t))
  if (/\d/.test(alfa)) partes.push(ilikeContiene('doc_cliente', alfa), ilikeContiene('nro_poliza', alfa))
  // Las vocales se vuelven comodín (_): "maria" encuentra "MARÍA" y "perez" encuentra "PÉREZ".
  const palabras = t.replace(/[%_\\]/g, '').split(/\s+/).filter((p) => p.length >= 2)
  if (palabras.length) partes.push(`and(${palabras.map((p) => `nombre_cliente.ilike.${valorFiltro(`%${p.replace(/[aeiouáéíóúü]/gi, '_')}%`)}`).join(',')})`)
  return partes.join(',')
}

export interface FilaRapida {
  id: number
  cliente_id: number | null
  nombre_cliente: string | null
  aseg_id: number | null
  ffin_poliza: string | null
}

/** Separa las vigentes (hasta hoy inclusive) de las vencidas; en cada grupo, la que vence más tarde primero. */
export function separarVigentes<T extends FilaRapida>(filas: T[], hoyISO: string): { vigentes: T[]; vencidas: T[] } {
  const orden = (a: T, b: T) => (b.ffin_poliza ?? '').localeCompare(a.ffin_poliza ?? '') || b.id - a.id
  const vigentes = filas.filter((f) => (f.ffin_poliza ?? '') >= hoyISO).sort(orden)
  const vencidas = filas.filter((f) => (f.ffin_poliza ?? '') < hoyISO).sort(orden)
  return { vigentes, vencidas }
}

/** Las líneas de emergencia con número, sin espacios sobrantes. */
export function lineasDe(a: Pick<Aseguradora, 'linea_emergencia_1' | 'linea_emergencia_2'> | null | undefined): string[] {
  return [a?.linea_emergencia_1, a?.linea_emergencia_2].map((l) => (l ?? '').trim()).filter(Boolean)
}

/** Mensaje listo para pegar en WhatsApp. null si la aseguradora no tiene líneas cargadas. */
export function mensajeEmergencia(aseguradora: string, lineas: string[], placa?: string | null): string | null {
  if (!lineas.length) return null
  const numeros = lineas.length === 1 ? lineas[0] : `${lineas[0]} o ${lineas[1]}`
  return `Línea de emergencia de ${aseguradora}${placa ? ` para el vehículo ${placa}` : ''}: ${numeros}`
}

/** Número para el enlace tel: (solo dígitos y +, #, *). */
export const enlaceTel = (n: string) => `tel:${n.replace(/[^\d+*#]/g, '')}`
