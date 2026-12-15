// Recordatorios para ofrecer un seguro más adelante. Van aparte de las pólizas y no cuentan en las cifras.

export type EstadoRecordatorio = 'P' | 'H' | 'D'

export const NOMBRE_ESTADO_RECORDATORIO: Record<EstadoRecordatorio, string> = { P: 'Pendientes', H: 'Hechos', D: 'Descartados' }

export interface RecordatorioOferta {
  id: number
  cliente_id: number
  poliza_id: number | null
  que_ofrecer: string
  /** AAAA-MM-DD */
  fecha: string
  nota: string | null
  estado: EstadoRecordatorio
  fcreado: string
  nombre_cliente?: string | null
  tel_cliente?: string | null
}

const aUTC = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN
}

/** Días desde hoy hasta la fecha (negativo si ya pasó). */
export function diasPara(fecha: string, hoyISO: string): number {
  return Math.round((aUTC(fecha) - aUTC(hoyISO)) / 86_400_000)
}

export type Situacion = 'vencido' | 'hoy' | 'proximo'

export function situacion(fecha: string, hoyISO: string): Situacion {
  const d = diasPara(fecha, hoyISO)
  return d < 0 ? 'vencido' : d === 0 ? 'hoy' : 'proximo'
}

export function textoPlazo(fecha: string, hoyISO: string): string {
  const d = diasPara(fecha, hoyISO)
  if (d === 0) return 'Hoy'
  if (d === 1) return 'Mañana'
  if (d === -1) return 'Ayer'
  if (d > 0) return d < 60 ? `En ${d} días` : `En ${Math.round(d / 30)} meses`
  return -d < 60 ? `Hace ${-d} días` : `Hace ${Math.round(-d / 30)} meses`
}

/** Pendientes: los más urgentes primero. Hechos y descartados: los más recientes primero. */
export function ordenarRecordatorios(lista: RecordatorioOferta[], estado: EstadoRecordatorio): RecordatorioOferta[] {
  return [...lista].sort((a, b) => (estado === 'P' ? a.fecha.localeCompare(b.fecha) : b.fecha.localeCompare(a.fecha)) || a.id - b.id)
}

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function filtrarRecordatorios(lista: RecordatorioOferta[], estado: EstadoRecordatorio, texto: string): RecordatorioOferta[] {
  const t = sinTildes(texto.trim())
  return lista.filter(
    (r) => r.estado === estado && (!t || sinTildes(`${r.nombre_cliente ?? ''} ${r.que_ofrecer} ${r.nota ?? ''}`).includes(t)),
  )
}

export function conteoPorEstado(lista: RecordatorioOferta[]): Record<EstadoRecordatorio, number> {
  const c: Record<EstadoRecordatorio, number> = { P: 0, H: 0, D: 0 }
  for (const r of lista) c[r.estado]++
  return c
}

/** Qué corregir en el formulario, o null si está bien (la base vuelve a comprobarlo). */
export function errorRecordatorio(clienteId: number | null, queOfrecer: string, fecha: Date | null): string | null {
  if (!clienteId) return 'Escoja el cliente.'
  if (!queOfrecer.trim()) return 'Escriba qué se le va a ofrecer.'
  if (queOfrecer.trim().length > 120) return 'Lo que se ofrece no puede pasar de 120 caracteres.'
  if (!fecha) return 'Escriba la fecha del recordatorio.'
  return null
}

/** Texto de la tarjeta del Inicio según cuántos hay pendientes y cuántos son para hoy o atrasados. */
export function detalleEnInicio(pendientes: number, porAtender: number): string {
  if (pendientes === 0) return 'Ofrecer seguros más adelante'
  if (porAtender === 0) return pendientes === 1 ? '1 pendiente, ninguno para hoy' : `${pendientes} pendientes, ninguno para hoy`
  return `${porAtender === 1 ? '1 para hoy o atrasado' : `${porAtender} para hoy o atrasados`} · ${pendientes} en total`
}

/**
 * Fecha propuesta al crear un recordatorio desde una póliza: 30 días antes de que venza, para tener tiempo
 * de ofrecer; si eso ya pasó (o no hay fecha de fin), mañana.
 */
export function fechaSugeridaDesdePoliza(fFin: Date | null, hoyD: Date): Date {
  const manana = new Date(hoyD.getFullYear(), hoyD.getMonth(), hoyD.getDate() + 1)
  if (!fFin) return manana
  const antes = new Date(fFin.getFullYear(), fFin.getMonth(), fFin.getDate() - 30)
  return antes.getTime() > manana.getTime() ? antes : manana
}
