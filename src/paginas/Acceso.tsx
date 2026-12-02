import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Tarjeta de acceso de la pantalla de Inicio. */
export function Acceso({ a, icono, titulo, detalle, color, contador }: { a: string; icono: ReactNode; titulo: string; detalle: string; color: string; contador?: number }) {
  return (
    <Link
      to={a}
      className="group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-shadow hover:shadow-md"
    >
      <div className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl [&_svg]:size-6', color)}>{icono}</div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{titulo}</div>
        <div className="text-[13px] text-ink-soft">{detalle}</div>
      </div>
      {(contador ?? 0) > 0 && (
        <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning-ink">
          <span aria-hidden="true">{contador}</span>
          <span className="sr-only">{contador === 1 ? '1 pendiente' : `${contador} pendientes`}</span>
        </span>
      )}
      <ChevronRight className="size-5 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}
