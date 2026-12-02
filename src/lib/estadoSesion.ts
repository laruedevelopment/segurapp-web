import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { NOVEDADES } from '@/lib/novedades'

// Estado de pantalla (búsquedas, filtros, pestaña) que sobrevive a entrar a una póliza y volver.
// Vive en sessionStorage: es de esta pestaña del navegador y se borra al cerrar sesión.

const PREFIJO = 'segurapp.vista.'

export function serializar(valor: unknown): string {
  return JSON.stringify(valor, function (this: Record<string, unknown>, k: string, v: unknown) {
    const original = this[k]
    return original instanceof Date ? { __fecha: original.getTime() } : v
  })
}

export function deserializar<T>(texto: string | null, inicial: T): T {
  if (texto == null) return inicial
  try {
    const v = JSON.parse(texto, (_k, x: unknown) =>
      x && typeof x === 'object' && '__fecha' in x ? new Date((x as { __fecha: number }).__fecha) : x,
    ) as unknown
    // Un objeto guardado antes puede no tener los campos nuevos: se completan con los iniciales.
    if (esObjeto(inicial) && esObjeto(v)) return { ...inicial, ...v } as T
    return v as T
  } catch {
    return inicial
  }
}

const esObjeto = (v: unknown): v is object => !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Set)

export function leerSesion<T>(clave: string, inicial: T): T {
  try {
    return deserializar(sessionStorage.getItem(PREFIJO + clave), inicial)
  } catch {
    return inicial
  }
}

export function guardarSesion(clave: string, valor: unknown) {
  try {
    sessionStorage.setItem(PREFIJO + clave, serializar(valor))
  } catch {
    /* sin almacenamiento: se comporta como antes */
  }
}

/** Como useState, pero recuerda el valor al volver a la pantalla (si las novedades están activas). */
export function useEstadoSesion<T>(clave: string, inicial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [valor, setValor] = useState<T>(() => {
    const base = typeof inicial === 'function' ? (inicial as () => T)() : inicial
    return NOVEDADES ? leerSesion(clave, base) : base
  })
  useEffect(() => {
    if (NOVEDADES) guardarSesion(clave, valor)
  }, [clave, valor])
  return [valor, setValor]
}

/** Olvida todas las búsquedas guardadas (al cerrar sesión). */
export function olvidarVistas() {
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith(PREFIJO)) sessionStorage.removeItem(k)
  } catch {
    /* nada que borrar */
  }
}
