import { useQuery } from '@tanstack/react-query'
import { aISO, hoy } from '@/lib/fechas'
import { db } from '@/lib/supabase'
import type { EstadoRecordatorio, RecordatorioOferta } from './recordatoriosOfertaLogica'

export const CLAVE_RECORDATORIOS = ['recordatorios-oferta'] as const

const COLS = 'id, cliente_id, poliza_id, que_ofrecer, fecha, nota, estado, fcreado'

/** Todos los recordatorios, con el nombre y teléfono del cliente (dos consultas: no depende de relaciones). */
export async function listarRecordatoriosOferta(): Promise<RecordatorioOferta[]> {
  const { data, error } = await db.from('recordatorios_oferta').select(COLS).order('fecha', { ascending: true }).limit(5000)
  if (error) throw error
  const filas = (data ?? []) as unknown as RecordatorioOferta[]
  const ids = [...new Set(filas.map((f) => f.cliente_id))]
  const clientes = new Map<number, { nombre_cliente: string; tel_cliente: string | null }>()
  for (let i = 0; i < ids.length; i += 200) {
    const { data: cs, error: e2 } = await db.from('clientes').select('id, nombre_cliente, tel_cliente').in('id', ids.slice(i, i + 200))
    if (e2) throw e2
    for (const c of (cs ?? []) as { id: number; nombre_cliente: string; tel_cliente: string | null }[]) clientes.set(c.id, c)
  }
  return filas.map((f) => ({ ...f, nombre_cliente: clientes.get(f.cliente_id)?.nombre_cliente ?? null, tel_cliente: clientes.get(f.cliente_id)?.tel_cliente ?? null }))
}

export function useRecordatoriosOferta() {
  return useQuery({ queryKey: CLAVE_RECORDATORIOS, queryFn: listarRecordatoriosOferta, staleTime: 30_000 })
}

/** Cuántos están pendientes y cuántos de ellos son para hoy o ya están atrasados (para el Inicio). */
export async function contarRecordatoriosOferta(): Promise<{ pendientes: number; porAtender: number }> {
  const hoyISO = aISO(hoy()) ?? ''
  const [total, atender] = await Promise.all([
    db.from('recordatorios_oferta').select('id', { count: 'exact', head: true }).eq('estado', 'P'),
    db.from('recordatorios_oferta').select('id', { count: 'exact', head: true }).eq('estado', 'P').lte('fecha', hoyISO),
  ])
  if (total.error) throw total.error
  if (atender.error) throw atender.error
  return { pendientes: total.count ?? 0, porAtender: atender.count ?? 0 }
}

export function useConteoRecordatoriosOferta(activo: boolean) {
  return useQuery({ queryKey: [...CLAVE_RECORDATORIOS, 'conteo'], queryFn: contarRecordatoriosOferta, enabled: activo, staleTime: 60_000 })
}

export interface DatosRecordatorio {
  clienteId: number
  queOfrecer: string
  fecha: Date
  nota: string
  polizaId?: number | null
}

export async function crearRecordatorioOferta(d: DatosRecordatorio): Promise<number> {
  const { data, error } = await db.rpc('recordatorio_oferta_crear', {
    p_cliente_id: d.clienteId,
    p_que_ofrecer: d.queOfrecer,
    p_fecha: aISO(d.fecha),
    p_nota: d.nota || null,
    p_poliza_id: d.polizaId ?? null,
  })
  if (error) throw error
  return data as number
}

export async function editarRecordatorioOferta(id: number, d: Omit<DatosRecordatorio, 'clienteId' | 'polizaId'>): Promise<void> {
  const { error } = await db.rpc('recordatorio_oferta_editar', {
    p_id: id,
    p_que_ofrecer: d.queOfrecer,
    p_fecha: aISO(d.fecha),
    p_nota: d.nota || null,
  })
  if (error) throw error
}

export async function cambiarEstadoRecordatorioOferta(id: number, estado: EstadoRecordatorio): Promise<void> {
  const { error } = await db.rpc('recordatorio_oferta_estado', { p_id: id, p_estado: estado })
  if (error) throw error
}
