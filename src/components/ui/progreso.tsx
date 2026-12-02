import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { porcentaje, porcentajeEstimado, textoAvance } from './progresoLogica'

/** Segundos transcurridos desde que el componente apareció. */
export function useSegundos(): number {
  const [s, setS] = useState(0)
  useEffect(() => {
    const inicio = Date.now()
    const t = setInterval(() => setS((Date.now() - inicio) / 1000), 250)
    return () => clearInterval(t)
  }, [])
  return s
}

export function Barra({ valor, className }: { valor: number; className?: string }) {
  return (
    <div className={cn('h-2.5 w-full overflow-hidden rounded-full bg-muted', className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={valor}>
      <div className="h-full rounded-full bg-gradient-to-r from-navy to-green transition-[width] duration-500 ease-out" style={{ width: `${valor}%` }} />
    </div>
  )
}

function Circulo({ valor }: { valor: number | null }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-32">
      <svg viewBox="0 0 120 120" className={cn('size-full -rotate-90', valor == null && 'animate-spin')} aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="11" className="stroke-muted" />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="11" strokeLinecap="round" className="stroke-green transition-[stroke-dashoffset] duration-500 ease-out" strokeDasharray={c} strokeDashoffset={c * (1 - (valor ?? 25) / 100)} />
      </svg>
      {valor != null && <span className="num absolute inset-0 flex items-center justify-center text-2xl font-extrabold text-navy">{valor}%</span>}
    </div>
  )
}

/** Descarga con total conocido: círculo que se llena, cuántas van y cuánto falta. */
export function CargaPolizas({ cargadas, total, titulo = 'Cargando el historial de pólizas' }: { cargadas: number; total: number | null; titulo?: ReactNode }) {
  const segundos = useSegundos()
  const p = porcentaje(cargadas, total)
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <Circulo valor={p} />
      <p className="text-[16px] font-bold text-navy">{titulo}</p>
      <p className="num text-ink-soft">{textoAvance(cargadas, total, segundos)}</p>
      {p != null && <Barra valor={p} className="max-w-sm" />}
      <p className="text-[12.5px] text-ink-soft">No cierre esta página.</p>
    </div>
  )
}

/** Aviso compacto para una recarga que ocurre sin tapar la pantalla. */
export function BarraPolizas({ cargadas, total, titulo }: { cargadas: number; total: number | null; titulo: string }) {
  const segundos = useSegundos()
  const p = porcentaje(cargadas, total)
  return (
    <div role="status" className="flex flex-col gap-1.5 rounded-xl border border-line bg-navy-soft px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-navy-dark">
        <span className="font-semibold">{titulo}{p != null && <span className="num"> {p}%</span>}</span>
        <span className="num">{textoAvance(cargadas, total, segundos)}</span>
      </div>
      <Barra valor={p ?? 5} className="bg-surface" />
    </div>
  )
}

/** Esperas sin total conocido (lectura con IA): avance aproximado y segundos que lleva. */
export function CargaEstimada({ titulo, esperado }: { titulo: ReactNode; esperado: number }) {
  const segundos = useSegundos()
  const p = porcentajeEstimado(segundos, esperado)
  return (
    <div role="status" className="flex flex-col gap-1.5 rounded-xl border border-line bg-navy-soft px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-navy-dark">
        <span className="font-semibold">{titulo}</span>
        <span className="num">{p}% aprox. · {Math.floor(segundos)} s</span>
      </div>
      <Barra valor={p} className="bg-surface" />
      <span className="text-[12px] text-ink-soft">{segundos > esperado * 2 ? 'Está tardando más de lo normal, pero sigue trabajando. No cierre esta pantalla.' : 'No cierre esta pantalla.'}</span>
    </div>
  )
}
