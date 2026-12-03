import { useCallback, useMemo, useState } from 'react'
import { Square, SquareCheck } from 'lucide-react'
import { marcarTodos, partirMarcas, ramoVisible, type MarcasRamo } from '@/datos/ramosVencimientosLogica'
import { useEstadoSesion } from '@/lib/estadoSesion'
import { cn } from '@/lib/utils'

/**
 * Las mismas marcas en todas las listas de vencimientos; se recuerdan mientras dure la sesión, salvo
 * la técnico-mecánica, que arranca sin marcar cada vez.
 */
export function useMarcasRamo(): [MarcasRamo, (m: MarcasRamo) => void] {
  const [guardadas, setGuardadas] = useEstadoSesion<MarcasRamo>('ramosVencimientos', {})
  const [deAhora, setDeAhora] = useState<MarcasRamo>({})
  const marcas = useMemo(() => ({ ...partirMarcas(guardadas).guardar, ...deAhora }), [guardadas, deAhora])
  const cambiar = useCallback(
    (m: MarcasRamo) => {
      const p = partirMarcas(m)
      setGuardadas(p.guardar)
      setDeAhora(p.deAhora)
    },
    [setGuardadas],
  )
  return [marcas, cambiar]
}

export function FiltroRamos({ ramos, marcas, onCambio }: { ramos: { nombre: string; n: number }[]; marcas: MarcasRamo; onCambio: (m: MarcasRamo) => void }) {
  if (ramos.length === 0) return null
  const ocultos = ramos.filter((r) => !ramoVisible(marcas, r.nombre))
  const nOcultas = ocultos.reduce((s, r) => s + r.n, 0)
  const soloCumplimiento = ocultos.length > 0 && ocultos.every((r) => /CUMPLIMIENTO/i.test(r.nombre))
  const enlace = 'text-[12.5px] font-semibold text-navy underline-offset-2 hover:underline'
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Ramos que se muestran">
      <span className="text-[13px] font-semibold">Ramos:</span>
      {ramos.map((r) => {
        const v = ramoVisible(marcas, r.nombre)
        return (
          <button
            key={r.nombre}
            type="button"
            aria-pressed={v}
            onClick={() => onCambio({ ...marcas, [r.nombre]: !v })}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-semibold transition-colors',
              v ? 'border-transparent bg-navy-soft text-navy-dark' : 'border-dashed border-line-strong text-ink-soft hover:bg-muted',
            )}
          >
            {v ? <SquareCheck className="size-3.5" aria-hidden="true" /> : <Square className="size-3.5" aria-hidden="true" />}
            {r.nombre} <span className="num opacity-70">{r.n}</span>
          </button>
        )
      })}
      <button type="button" className={cn(enlace, 'ml-1')} onClick={() => onCambio({ ...marcas, ...marcarTodos(ramos, true) })}>Todos</button>
      <span aria-hidden="true" className="text-ink-soft">·</span>
      <button type="button" className={enlace} onClick={() => onCambio({ ...marcas, ...marcarTodos(ramos, false) })}>Ninguno</button>
      {nOcultas > 0 && (
        <span className="w-full text-[12px] text-ink-soft">
          {nOcultas} {soloCumplimiento ? 'de cumplimiento ' : ''}{nOcultas === 1 ? 'oculta' : 'ocultas'} ·{' '}
          <button type="button" className={enlace} onClick={() => onCambio({ ...marcas, ...marcarTodos(ocultos, true) })}>Mostrar</button>
        </span>
      )}
    </div>
  )
}
