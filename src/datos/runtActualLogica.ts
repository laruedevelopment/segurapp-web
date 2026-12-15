// Cuándo se reutiliza lo ya consultado del RUNT y cómo se le explica a quien pidió consultar.

/** "hace 5 minutos", "hace 2 horas"… a partir de la fecha de la consulta guardada. */
export function haceCuanto(consultadoEn: string, ahora: Date): string {
  const min = Math.max(0, Math.round((ahora.getTime() - new Date(consultadoEn).getTime()) / 60_000))
  if (min < 1) return 'hace un momento'
  if (min < 60) return `hace ${min} ${min === 1 ? 'minuto' : 'minutos'}`
  const h = Math.round(min / 60)
  if (h < 48) return `hace ${h} ${h === 1 ? 'hora' : 'horas'}`
  return `hace ${Math.round(h / 24)} días`
}

/** Aviso cuando se pidió consultar y se devolvió lo guardado (no se gastó cupo). */
export function avisoReutilizado(consultadoEn: string, ahora: Date): string {
  return `Se reutilizó la consulta ${haceCuanto(consultadoEn, ahora)} (no se gastó cupo). Si acaba de comprar el SOAT, el RUNT puede tardar en reflejarlo: intente de nuevo más tarde.`
}
