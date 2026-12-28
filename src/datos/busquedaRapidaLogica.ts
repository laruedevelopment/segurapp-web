import { claveGrupo } from './grupoPolizaLogica'
// Búsqueda rápida del Inicio: encontrar las pólizas de un cliente por placa, documento o nombre, y
// armar lo que el asesor le reenvía (la línea de emergencia de la aseguradora).

import { ASISTENCIA } from '@/lib/novedades'
import { ilikeContiene, normalizarAlfanumerico, normalizarTexto, valorFiltro } from '@/lib/filtros'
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

type Lineas = Pick<Aseguradora, 'linea_emergencia_1' | 'linea_emergencia_2' | 'linea_soat_1' | 'linea_soat_2'>
const limpias = (l: (string | null | undefined)[]) => l.map((x) => (x ?? '').trim()).filter(Boolean)

/**
 * Las líneas a mostrar, sin espacios sobrantes. Para un SOAT, las del SOAT; si la aseguradora no las
 * tiene cargadas, las generales (soat = false en el resultado).
 */
export function lineasDe(a: Lineas | null | undefined, esSoat = false): { numeros: string[]; soat: boolean } {
  const soat = esSoat ? limpias([a?.linea_soat_1, a?.linea_soat_2]) : []
  if (soat.length) return { numeros: soat, soat: true }
  return { numeros: limpias([a?.linea_emergencia_1, a?.linea_emergencia_2]), soat: false }
}

/**
 * La aseguradora del catálogo a la que corresponde el nombre que trae el RUNT ("SEGUROS GENERALES
 * SURAMERICANA S.A." → "SURA"): la activa de nombre más largo que esté contenida en el del RUNT.
 */
export function aseguradoraDelRunt<T extends Pick<Aseguradora, 'nombre_aseg' | 'estado_aseg'>>(nombreRunt: string | null | undefined, catalogo: T[]): T | null {
  const limpio = (s: string) => normalizarTexto(s).replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
  const objetivo = ` ${limpio(nombreRunt ?? '')} `
  let mejor: T | null = null
  let largo = 0
  for (const a of catalogo) {
    const n = limpio(a.nombre_aseg)
    if (!a.estado_aseg || n.length < 4 || n === 'INDEFINIDA' || n.length <= largo) continue
    if (objetivo.includes(n)) {
      mejor = a
      largo = n.length
    }
  }
  return mejor
}

interface FichaSoat {
  soat_aseguradora: string | null
  soat_numero: string | null
  soat_vence: string | null
  datos?: { soat?: { numero: string | null; aseguradora: string | null; vence: string | null }[] }
}

/** El SOAT más reciente de la ficha del RUNT (de las columnas, o del detalle si estas vienen vacías). */
export function soatDeFicha(f: FichaSoat | null | undefined): { aseguradora: string; numero: string | null; vence: string | null } | null {
  const d = f?.datos?.soat?.[0]
  const aseguradora = f?.soat_aseguradora || d?.aseguradora
  return f && aseguradora ? { aseguradora, numero: f.soat_numero ?? d?.numero ?? null, vence: f.soat_vence ?? d?.vence ?? null } : null
}

/** ¿La aseguradora de la póliza es la "sin definir" del catálogo? */
export const esIndefinida = (nombre: string | null | undefined) => !nombre || /^\s*INDEFINIDA\s*$/i.test(nombre)

/** Mensaje listo para pegar en WhatsApp. null si la aseguradora no tiene líneas cargadas. */
export function mensajeEmergencia(aseguradora: string, lineas: string[], placa?: string | null, soat = false): string | null {
  if (!lineas.length) return null
  const numeros = lineas.length === 1 ? lineas[0] : `${lineas[0]} o ${lineas[1]}`
  const tipo = ASISTENCIA ? (soat ? 'asistencia del SOAT' : 'asistencia') : soat ? 'atención del SOAT' : 'emergencia'
  return `Línea de ${tipo} de ${aseguradora}${placa ? ` para el vehículo ${placa}` : ''}: ${numeros}`
}

/** Número para el enlace tel: (solo dígitos y +, #, *). */
export const enlaceTel = (n: string) => `tel:${n.replace(/[^\d+*#]/g, '')}`

export interface FechaPorRecordar {
  /** El primer registro, para abrirlo. */
  id: number
  que: string
  bien: string | null
  vence: string | null
  /** Cuántos registros iguales hay. */
  veces: number
}

/** Junta los recordatorios iguales (mismo asunto, bien y fecha) en una sola línea. */
export function fechasPorRecordar(filas: { id: number; nombre_ramo: string | null; nombre_prod: string | null; bien_asegurado: string | null; ffin_poliza: string | null }[]): FechaPorRecordar[] {
  const porClave = new Map<string, FechaPorRecordar>()
  for (const f of filas) {
    const texto = `${f.nombre_prod ?? ''} ${f.nombre_ramo ?? ''}`
    const que = /RTM|TECNI/i.test(texto) ? 'revisión técnico-mecánica'
      : /SOAT/i.test(texto) ? 'SOAT'
      : (f.nombre_prod ?? '').replace(/^\s*REC(ORDATORIOS?)?\b\s*/i, '').trim().toLowerCase() || 'fecha'
    const vence = f.ffin_poliza?.slice(0, 10) ?? null
    const clave = `${que}|${(f.bien_asegurado ?? '').replace(/[^0-9A-Za-z]/g, '').toUpperCase()}|${vence}`
    const ya = porClave.get(clave)
    if (ya) ya.veces++
    else porClave.set(clave, { id: f.id, que, bien: f.bien_asegurado, vence, veces: 1 })
  }
  return [...porClave.values()]
}

/**
 * Junta cada póliza con sus anexos (misma aseguradora, número base, fin de vigencia, cliente y placa).
 * La principal es la del número más corto: la original, sin el número de anexo.
 */
export function juntarAnexos<T extends { id: number; nro_poliza: string | null; aseg_id: number | null; ffin_poliza: string | null; cliente_id: number | null; bien_asegurado: string | null; estado_poliza_id: string | null }>(filas: T[]): { poliza: T; anexos: T[] }[] {
  const porClave = new Map<string, T[]>()
  for (const f of filas) {
    const grupo = claveGrupo(f.aseg_id, f.nro_poliza)
    // Las anuladas no se mezclan con las vigentes: cada cuadro conserva su etiqueta.
    const clave = grupo ? [grupo, f.ffin_poliza?.slice(0, 10), f.cliente_id, extraerPlaca(f.bien_asegurado), f.estado_poliza_id === 'A'].join('|') : `id${f.id}`
    const ya = porClave.get(clave)
    if (ya) ya.push(f)
    else porClave.set(clave, [f])
  }
  return [...porClave.values()].map((g) => {
    const [poliza, ...anexos] = [...g].sort((a, b) => (a.nro_poliza?.length ?? 0) - (b.nro_poliza?.length ?? 0) || a.id - b.id)
    return { poliza, anexos }
  })
}
