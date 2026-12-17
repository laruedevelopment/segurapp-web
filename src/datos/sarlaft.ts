import { db } from '@/lib/supabase'
import type { DatosSarlaft, ResumenSarlaft, Sarlaft } from './sarlaftLogica'

export const CLAVE_SARLAFT = ['sarlaft'] as const
const RESUMEN = 'id, doc_norm, tipo_documento, nombre, fecha_diligenciamiento, aseguradora, enlace, anulado'

export async function listarSarlaft(): Promise<ResumenSarlaft[]> {
  const filas: ResumenSarlaft[] = []
  // De a 1.000, que es el tope por consulta.
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await db.from('sarlaft').select(RESUMEN).eq('anulado', false).order('id', { ascending: true }).range(desde, desde + 999)
    if (error) throw error
    filas.push(...((data ?? []) as unknown as ResumenSarlaft[]))
    if ((data ?? []).length < 1000) return filas
  }
}

/** Solo lo necesario para mostrar el estado, sin los datos financieros. */
export async function ultimoSarlaftDe(docNorm: string): Promise<ResumenSarlaft | null> {
  const { data, error } = await db.from('sarlaft').select(RESUMEN).eq('doc_norm', docNorm).eq('anulado', false)
    .order('fecha_diligenciamiento', { ascending: false }).order('id', { ascending: false }).limit(1)
  if (error) throw error
  return ((data ?? [])[0] as unknown as ResumenSarlaft | undefined) ?? null
}

/** Todos los formularios de una persona, del más reciente al más antiguo. */
export async function historialSarlaft(docNorm: string): Promise<Sarlaft[]> {
  const { data, error } = await db.from('sarlaft').select(`${RESUMEN}, datos, fcreado`).eq('doc_norm', docNorm)
    .order('fecha_diligenciamiento', { ascending: false }).order('id', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as Sarlaft[]
}

export interface ClienteDeDoc {
  id: number
  nombre_cliente: string
  doc_cliente_norm: string
}

export async function clientesPorDocumento(docs: string[]): Promise<ClienteDeDoc[]> {
  const filas: ClienteDeDoc[] = []
  for (let i = 0; i < docs.length; i += 200) {
    const { data, error } = await db.from('clientes').select('id, nombre_cliente, doc_cliente_norm').in('doc_cliente_norm', docs.slice(i, i + 200))
    if (error) throw error
    filas.push(...((data ?? []) as unknown as ClienteDeDoc[]))
  }
  return filas
}

export async function guardarSarlaft(f: Omit<Sarlaft, 'id' | 'anulado' | 'fcreado'> & { usuario_id: number }) {
  const { error } = await db.from('sarlaft').insert(f)
  if (error) throw error
}

export async function editarSarlaft(f: { id: number; nombre: string; tipo_documento: string | null; fecha: string; aseguradora: string | null; datos: DatosSarlaft }) {
  // Por la función de la base: guarda copia de lo anterior y recalcula el documento.
  const { error } = await db.rpc('sarlaft_editar', {
    p_id: f.id, p_nombre: f.nombre, p_tipo_documento: f.tipo_documento, p_fecha: f.fecha, p_aseguradora: f.aseguradora, p_datos: f.datos,
  })
  if (error) throw error
}

export async function anularSarlaft(id: number) {
  // Por la función de la base: comprueba el permiso, deja quién y cuándo, y avisa si no anuló nada.
  const { error } = await db.rpc('sarlaft_anular', { p_id: id })
  if (error) throw error
}

export async function guardarEnlaceSarlaft(id: number, enlace: string | null) {
  const { error } = await db.from('sarlaft').update({ enlace }).eq('id', id)
  if (error) throw error
}
