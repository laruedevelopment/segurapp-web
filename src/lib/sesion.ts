import { useSyncExternalStore } from 'react'
import { db, fijarToken } from './supabase'
import type { Usuario } from './tipos'
import { olvidarVistas } from './estadoSesion'

interface EstadoSesion {
  usuario: Usuario
  token: string
  /** Segundos Unix en que vence el token (14 días después del login). */
  expira: number
}

// La copia de pruebas se publica en el mismo sitio (/pruebas/): su sesión se guarda aparte para que
// iniciar sesión en una no cierre ni pise la de la otra. Producción conserva su clave de siempre.
const CLAVE = (import.meta.env.VITE_APP_ENV as string | undefined) === 'prod' ? 'segurapp.sesion' : 'segurapp.sesion.pruebas'

// Modo demo: arranca con la sesión de un administrador ficticio (sin escribir clave).
const sesionDemo = (): EstadoSesion => ({
  usuario: { id: 1, apodo_usuario: 'ADMIN', nombre_usuario: 'Administrador Demo', rol: 'A', asesor_id: null, correo_usuario: 'admin@agenciademo.co', estado_usuario: true },
  token: 'demo',
  expira: Math.floor(Date.now() / 1000) + 12 * 3600,
})

let sesion: EstadoSesion | null = import.meta.env.VITE_DEMO === '1' ? sesionDemo() : leerGuardada()
let timer: ReturnType<typeof setTimeout> | null = null
const oyentes = new Set<() => void>()

/** Qué hacer cuando vence la sesión (lo configura el router). */
let alVencer: ((mensaje?: string) => void) | null = null
export function configurarAlVencer(fn: (mensaje?: string) => void) {
  alVencer = fn
}

/**
 * Qué borrar al cerrar sesión (lo configura main.tsx: la caché de consultas).
 * El siguiente usuario del mismo equipo no debe ver lo que cargó el anterior.
 */
let alCerrar: (() => void) | null = null
export function configurarAlCerrar(fn: () => void) {
  alCerrar = fn
}

function leerGuardada(): EstadoSesion | null {
  try {
    const raw = localStorage.getItem(CLAVE)
    if (!raw) return null
    const s = JSON.parse(raw) as EstadoSesion
    if (!s?.token || !s.expira || s.expira * 1000 <= Date.now() + 60_000) {
      localStorage.removeItem(CLAVE)
      return null
    }
    return s
  } catch {
    return null
  }
}

function avisar() {
  for (const o of oyentes) o()
}

function programarVencimiento() {
  if (timer) clearTimeout(timer)
  timer = null
  if (!sesion) return
  const restante = sesion.expira * 1000 - Date.now() - 60_000
  timer = setTimeout(() => {
    cerrarSesion()
    alVencer?.()
  }, Math.max(0, restante))
}

// Al cargar la página con una sesión guardada, se retoma.
if (sesion) {
  fijarToken(sesion.token)
  programarVencimiento()
}

// Si se cierra sesión en otra pestaña, esta también se cierra (sin esto seguiría
// con su copia del token hasta que venza).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === CLAVE && e.newValue === null && sesion) {
      cerrarSesion()
      alVencer?.('Cerró sesión en otra pestaña. Inicie sesión de nuevo.')
    }
  })
}

export function obtenerSesion() {
  return sesion
}

export function useSesion() {
  return useSyncExternalStore(
    (cb) => {
      oyentes.add(cb)
      return () => oyentes.delete(cb)
    },
    () => sesion,
  )
}

export type ResultadoLogin = { ok: true } | { ok: false; mensaje: string }

/**
 * Verifica apodo + clave con la Edge Function `login`. La verificación
 * ocurre en la base (bcrypt, bloqueo tras 5 intentos en 15 minutos); la
 * función solo firma el token (14 días).
 */
export async function iniciarSesion(apodo: string, clave: string): Promise<ResultadoLogin> {
  const { data, error } = await db.functions.invoke('login', {
    body: { apodo: apodo.trim(), clave },
  })
  if (error) {
    let mensaje = 'No se pudo iniciar sesión. Intente de nuevo en un momento.'
    const ctx = (error as { context?: Response }).context
    if (ctx && typeof ctx.json === 'function') {
      try {
        const cuerpo = await ctx.json()
        if (cuerpo?.error) mensaje = cuerpo.error
      } catch {
        /* respuesta sin JSON */
      }
      if (ctx.status === 401) mensaje = 'Usuario o contraseña incorrectos.'
    }
    return { ok: false, mensaje }
  }

  const { usuario, accessToken, expiresAt } = data as {
    usuario: Usuario
    accessToken: string
    expiresAt: number
  }
  sesion = { usuario, token: accessToken, expira: expiresAt }
  fijarToken(accessToken)
  try {
    localStorage.setItem(CLAVE, JSON.stringify(sesion))
  } catch {
    /* sin almacenamiento: la sesión dura mientras la pestaña esté abierta */
  }
  programarVencimiento()
  avisar()
  return { ok: true }
}

/** Cambia datos del usuario de la sesión (por ejemplo, que ya no tiene clave temporal) y lo guarda. */
export function actualizarUsuarioSesion(cambios: Partial<Usuario>) {
  if (!sesion) return
  sesion = { ...sesion, usuario: { ...sesion.usuario, ...cambios } }
  try {
    localStorage.setItem(CLAVE, JSON.stringify(sesion))
  } catch {
    /* sin almacenamiento: vale mientras la pestaña esté abierta */
  }
  avisar()
}

/** Olvida el usuario y vuelve a la clave pública. */
export function cerrarSesion() {
  olvidarVistas()
  sesion = null
  fijarToken(null)
  alCerrar?.()
  if (timer) clearTimeout(timer)
  timer = null
  try {
    localStorage.removeItem(CLAVE)
  } catch {
    /* nada */
  }
  avisar()
}

/** Roles: A = Administrador, S = acceso a comisiones, D = Digitador. */
export const rolDe = (u: Usuario | null | undefined) => (u?.rol ?? '').toUpperCase()
export const esAdmin = (u: Usuario | null | undefined) => rolDe(u) === 'A'
/** Reportes de comisiones y pagos: todos los roles con sesión (el Digitador también). */
export const veComisiones = (u: Usuario | null | undefined) => ['A', 'S', 'D'].includes(rolDe(u))
export const usuarioId = () => sesion?.usuario.id ?? null
