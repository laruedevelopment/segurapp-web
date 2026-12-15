// Reglas de la contraseña nueva, para avisar antes de enviarla (la base las vuelve a comprobar).

export const MIN_CLAVE = 8
export const MAX_CLAVE = 128

/** Qué corregir en el formulario de cambio de contraseña, o null si está bien. */
export function errorClaveNueva(actual: string, nueva: string, confirmacion: string): string | null {
  if (!actual) return 'Escriba su contraseña actual.'
  if (nueva.length < MIN_CLAVE) return `La contraseña nueva debe tener al menos ${MIN_CLAVE} caracteres.`
  if (nueva.length > MAX_CLAVE) return `La contraseña nueva no puede pasar de ${MAX_CLAVE} caracteres.`
  if (nueva === actual) return 'La contraseña nueva debe ser distinta de la actual.'
  if (nueva !== confirmacion) return 'La confirmación no coincide con la contraseña nueva.'
  return null
}

/** Qué corregir en el formulario de recuperación, o null si está bien. */
export function errorRecuperar(apodo: string, correo: string, nueva: string, confirmacion: string): string | null {
  if (!apodo.trim()) return 'Escriba su usuario.'
  if (!/^\S+@\S+\.\S+$/.test(correo.trim())) return 'Escriba el correo registrado en el sistema.'
  if (nueva.length < MIN_CLAVE) return `La contraseña nueva debe tener al menos ${MIN_CLAVE} caracteres.`
  if (nueva.length > MAX_CLAVE) return `La contraseña nueva no puede pasar de ${MAX_CLAVE} caracteres.`
  if (nueva !== confirmacion) return 'La confirmación no coincide con la contraseña nueva.'
  return null
}

export type ResultadoCambioClave = 'ok' | 'incorrecta' | 'bloqueado' | 'corta' | 'igual'

export function mensajeCambioClave(r: ResultadoCambioClave): string {
  switch (r) {
    case 'ok': return 'Contraseña cambiada.'
    case 'incorrecta': return 'La contraseña actual no es correcta.'
    case 'bloqueado': return 'Demasiados intentos fallidos. Espere 15 minutos e intente de nuevo.'
    case 'corta': return `La contraseña nueva debe tener entre ${MIN_CLAVE} y ${MAX_CLAVE} caracteres.`
    case 'igual': return 'La contraseña nueva debe ser distinta de la actual.'
  }
}
