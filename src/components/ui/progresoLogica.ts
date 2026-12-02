// Cuentas del progreso de carga (sin React, se prueban solas).

const enteros = new Intl.NumberFormat('es-CO')

/** Porcentaje real (0–99 mientras carga: el 100 % es cuando ya se muestra la pantalla). */
export function porcentaje(cargadas: number, total: number | null): number | null {
  if (!total || total <= 0) return null
  return Math.min(99, Math.max(0, Math.floor((cargadas / total) * 100)))
}

/** Porcentaje estimado cuando no se conoce el total: avanza rápido al principio y nunca llega a 100. */
export function porcentajeEstimado(segundos: number, esperado: number): number {
  if (segundos <= 0) return 0
  return Math.min(95, Math.floor(95 * (1 - Math.exp((-1.6 * segundos) / Math.max(1, esperado)))))
}

/** Segundos que faltan según el ritmo que lleva; null mientras no haya con qué calcular. */
export function segundosRestantes(cargadas: number, total: number | null, segundos: number): number | null {
  if (!total || cargadas <= 0 || segundos < 1.5 || cargadas >= total) return null
  return Math.max(1, Math.ceil(((total - cargadas) * segundos) / cargadas))
}

export function textoAvance(cargadas: number, total: number | null, segundos: number): string {
  if (!total) return cargadas > 0 ? `${enteros.format(cargadas)} pólizas cargadas` : 'Conectando…'
  const faltan = segundosRestantes(cargadas, total, segundos)
  return `${enteros.format(Math.min(cargadas, total))} de ${enteros.format(total)} pólizas${faltan ? ` · faltan unos ${faltan} s` : ''}`
}
