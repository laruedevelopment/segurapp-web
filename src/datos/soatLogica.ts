// Cruce de las pólizas de vehículos con sus SOAT: qué placas no tienen SOAT, cuál venció y cuál vence pronto.

import { extraerPlacas, placasDePoliza } from '@/lib/placa'
import { proximoVencimiento, type Proximo } from './soatRtmLogica'
import { sumarAnios } from '@/lib/fechas'

export type EstadoSoat = 'sin' | 'vencido' | 'porVencer' | 'vigente'

export const DIAS_SOAT_POR_VENCER = 45

export interface VehiculoPoliza {
  id: number
  clienteId: number | null
  nombreCliente: string | null
  tel: string | null
  bien: string | null
  /** Observaciones: en las colectivas traen las placas. */
  obs?: string | null
  ramo: string | null
  producto: string | null
  nombreAseg: string | null
  asesor: string | null
  vence: string
  /** La placa solo tiene registrado el SOAT: no hay otra póliza vigente de ese vehículo. */
  soloSoat?: boolean
}

export interface SoatRegistro {
  clienteId: number | null
  bien: string | null
  /** Solo se miran si el bien no trae placas (SOAT de colectivas). */
  obs?: string | null
  vence: string
}

/** Las placas de un SOAT: las del bien y, si ahí no hay ninguna, las de las observaciones. */
export function placasDeSoat(bien: string | null, obs?: string | null): string[] {
  const delBien = extraerPlacas(bien)
  return delBien.length ? delBien : extraerPlacas(obs)
}

export interface FilaSoat {
  placa: string
  /** La póliza del vehículo de la que se tomó el cliente (la de vencimiento más lejano). */
  vehiculo: VehiculoPoliza
  soatVence: string | null
  estado: EstadoSoat
  /** Días hasta el vencimiento del SOAT (negativo = vencido); null si no tiene. */
  dias: number | null
  /** Fecha sugerida para el siguiente SOAT (vencimiento actual + 1 año), solo si el actual sigue vigente. */
  finSugerido: string | null
  /** Revisión técnico-mecánica, cuando el RUNT la trae. */
  rtmVence: string | null
  rtmDias: number | null
  /** Lo primero que vence entre SOAT y RTM, y en qué grupo deja al vehículo (sin SOAT manda). */
  proximo: Proximo | null
  estadoProximo: EstadoSoat
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const aDate = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}
const diasEntre = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000)

export const esTodoRiesgo = (v: Pick<VehiculoPoliza, 'producto' | 'ramo'>) => /todo\s*riesgo/i.test(`${v.producto ?? ''} ${v.ramo ?? ''}`)

/**
 * Filtra por placa o cliente y, si se pide, solo todo riesgo. Cuando ningún producto dice "todo
 * riesgo" ese filtro no se aplica: dejaría la lista vacía y la casilla ni siquiera se muestra.
 */
export function filtrarVehiculos(filas: FilaSoat[], q: string, soloTodoRiesgo: boolean): FilaSoat[] {
  const t = q.trim().toLowerCase()
  const porTipo = soloTodoRiesgo && filas.some((f) => esTodoRiesgo(f.vehiculo))
  return filas.filter(
    (f) =>
      (!porTipo || esTodoRiesgo(f.vehiculo)) &&
      (!t || f.placa.toLowerCase().includes(t) || (f.vehiculo.nombreCliente ?? '').toLowerCase().includes(t)),
  )
}

/** Cuántos vehículos hay en cada estado del SOAT. */
export function contarPorEstado(filas: FilaSoat[]): Record<EstadoSoat, number> {
  const n: Record<EstadoSoat, number> = { sin: 0, vencido: 0, porVencer: 0, vigente: 0 }
  for (const f of filas) n[f.estadoProximo]++
  return n
}

export function estadoSoat(dias: number | null): EstadoSoat {
  if (dias == null) return 'sin'
  if (dias < 0) return 'vencido'
  return dias <= DIAS_SOAT_POR_VENCER ? 'porVencer' : 'vigente'
}

/**
 * Una fila por placa (las pólizas sin placa se ignoran). [soloSoat] son registros de SOAT: aportan
 * las placas que no tienen otra póliza de vehículo.
 */
export function cruzarSoat(vehiculos: VehiculoPoliza[], soats: SoatRegistro[], hoy: Date, soloSoat: VehiculoPoliza[] = [], rtm: Map<string, string> = new Map()): FilaSoat[] {
  const ultimoSoat = new Map<string, string>()
  for (const s of soats) {
    for (const placa of placasDeSoat(s.bien, s.obs)) {
      const m = ultimoSoat.get(placa)
      if (!m || s.vence > m) ultimoSoat.set(placa, s.vence)
    }
  }
  const porPlaca = new Map<string, VehiculoPoliza>()
  for (const v of vehiculos) {
    // Póliza colectiva: cada vehículo (placa) es una fila.
    for (const placa of placasDePoliza(v.bien, v.obs)) {
      const m = porPlaca.get(placa)
      if (!m || v.vence > m.vence) porPlaca.set(placa, v)
    }
  }
  const conPoliza = new Set(porPlaca.keys())
  for (const v of soloSoat) {
    for (const placa of placasDeSoat(v.bien, v.obs)) {
      if (conPoliza.has(placa)) continue
      const m = porPlaca.get(placa)
      if (!m || v.vence > m.vence) porPlaca.set(placa, { ...v, soloSoat: true })
    }
  }
  const filas: FilaSoat[] = []
  for (const [placa, vehiculo] of porPlaca) {
    const soatVence = ultimoSoat.get(placa) ?? null
    const dias = soatVence ? diasEntre(hoy, aDate(soatVence)) : null
    let finSugerido: string | null = null
    // Solo si el SOAT sigue vigente: uno vencido se renueva desde la compra, no desde la fecha anterior.
    if (soatVence && dias != null && dias >= 0) {
      const sug = sumarAnios(aDate(soatVence), 1)
      if (sug >= hoy) finSugerido = iso(sug)
    }
    const rtmVence = rtm.get(placa) ?? null
    const rtmDias = rtmVence ? diasEntre(hoy, aDate(rtmVence)) : null
    const proximo = proximoVencimiento({ vence: soatVence, dias }, { vence: rtmVence, dias: rtmDias })
    const estado = estadoSoat(dias)
    filas.push({ placa, vehiculo, soatVence, estado, dias, finSugerido, rtmVence, rtmDias, proximo, estadoProximo: estado === 'sin' ? 'sin' : estadoSoat(proximo!.dias) })
  }
  // Lo más urgente primero: sin SOAT, vencidos (los más recientes), por vencer, vigentes.
  const peso = { sin: 0, vencido: 1, porVencer: 2, vigente: 3 } as const
  return filas.sort((a, b) => peso[a.estadoProximo] - peso[b.estadoProximo] || (a.proximo?.dias ?? 0) - (b.proximo?.dias ?? 0) || a.placa.localeCompare(b.placa))
}
