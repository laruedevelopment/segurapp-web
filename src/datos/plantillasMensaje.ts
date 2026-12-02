import { useQuery } from '@tanstack/react-query'
import { db } from '@/lib/supabase'
import { PLANTILLAS_ORIGINALES, type ClavePlantilla, type Plantillas } from './plantillasMensajeLogica'

export const CLAVE_PLANTILLAS = ['plantillas-mensaje'] as const

export interface PlantillasGuardadas {
  textos: Plantillas
  /** Cuáles cambió la agencia. */
  propias: ClavePlantilla[]
}

export async function listarPlantillas(): Promise<PlantillasGuardadas> {
  const { data, error } = await db.from('plantillas_mensaje').select('clave, texto')
  if (error) throw error
  const textos: Plantillas = { ...PLANTILLAS_ORIGINALES }
  const propias: ClavePlantilla[] = []
  for (const f of (data ?? []) as unknown as { clave: ClavePlantilla; texto: string }[]) {
    if (!Object.hasOwn(PLANTILLAS_ORIGINALES, f.clave)) continue
    textos[f.clave] = f.texto
    propias.push(f.clave)
  }
  return { textos, propias }
}

export const usePlantillas = () => useQuery({ queryKey: CLAVE_PLANTILLAS, queryFn: listarPlantillas, staleTime: 60_000, retry: false })

export async function guardarPlantilla(clave: ClavePlantilla, texto: string, usuarioId: number) {
  const { error } = await db.from('plantillas_mensaje').upsert({ clave, texto, usuario_id: usuarioId, factualizado: new Date().toISOString() }, { onConflict: 'clave' })
  if (error) throw error
}

/** Vuelve al texto original. */
export async function restaurarPlantilla(clave: ClavePlantilla) {
  const { error } = await db.from('plantillas_mensaje').delete().eq('clave', clave)
  if (error) throw error
}
