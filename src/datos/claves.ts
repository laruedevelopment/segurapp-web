import { db } from '@/lib/supabase'
import type { ResultadoCambioClave } from './clavesLogica'

/** Cambia la contraseña de quien tiene la sesión. La base comprueba la actual y limita los intentos. */
export async function cambiarMiClave(actual: string, nueva: string): Promise<ResultadoCambioClave> {
  const { data, error } = await db.rpc('cambiar_mi_clave', { p_actual: actual, p_nueva: nueva })
  if (error) throw error
  return data as ResultadoCambioClave
}

/**
 * «¿Olvidó su contraseña?»: sin sesión, con el usuario y el correo registrado. Devuelve null si quedó
 * cambiada o el mensaje de por qué no.
 */
export async function recuperarClave(apodo: string, correo: string, claveNueva: string): Promise<string | null> {
  const { error } = await db.functions.invoke('login', {
    body: { accion: 'recuperar', apodo: apodo.trim(), correo: correo.trim(), claveNueva },
  })
  if (!error) return null
  let mensaje = 'No se pudo cambiar la contraseña. Intente de nuevo en un momento.'
  const ctx = (error as { context?: Response }).context
  if (ctx && typeof ctx.json === 'function') {
    try {
      const cuerpo = await ctx.json()
      if (cuerpo?.error) mensaje = cuerpo.error
    } catch {
      /* respuesta sin JSON */
    }
  }
  return mensaje
}

/** Solo administradores. Devuelve la contraseña temporal, que no se puede volver a ver. */
export async function asignarClaveTemporal(usuarioId: number): Promise<string> {
  const { data, error } = await db.rpc('asignar_clave_temporal', { p_usuario_id: usuarioId })
  if (error) throw error
  return data as string
}
