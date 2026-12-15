import { db } from '@/lib/supabase'
import type { ResultadoCambioClave } from './clavesLogica'

/** Cambia la contraseña de quien tiene la sesión. La base comprueba la actual y limita los intentos. */
export async function cambiarMiClave(actual: string, nueva: string): Promise<ResultadoCambioClave> {
  const { data, error } = await db.rpc('cambiar_mi_clave', { p_actual: actual, p_nueva: nueva })
  if (error) throw error
  return data as ResultadoCambioClave
}

/** Solo administradores. Devuelve la contraseña temporal, que no se puede volver a ver. */
export async function asignarClaveTemporal(usuarioId: number): Promise<string> {
  const { data, error } = await db.rpc('asignar_clave_temporal', { p_usuario_id: usuarioId })
  if (error) throw error
  return data as string
}
