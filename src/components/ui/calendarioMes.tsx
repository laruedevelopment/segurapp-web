import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MESES, fmtFecha, hoy } from '@/lib/fechas'
import { cn } from '@/lib/utils'
import { aniosDelSelector, celdasDelMes, moverMes } from './calendarioLogica'
import type { Rango } from './fecha'

const DIAS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']

const mismoDia = (a: Date | null | undefined, b: Date | null | undefined) =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

const claseSelector = 'h-8 cursor-pointer rounded-lg border border-transparent bg-transparent px-1.5 text-[14px] font-bold text-navy hover:border-line hover:bg-muted'
const claseFlecha = 'flex size-8 items-center justify-center rounded-lg text-ink-soft hover:bg-muted hover:text-navy'

function Mes({ visible, seleccion, onDia }: { visible: Date; seleccion: Rango; onDia: (d: Date) => void }) {
  const hoyD = hoy()
  const { desde, hasta } = seleccion
  return (
    <div>
      <div className="grid grid-cols-7 pb-1 text-center text-[11px] font-semibold text-ink-soft/70">
        {DIAS.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {celdasDelMes(visible).map((d, i) => {
          if (!d) return <span key={'v' + i} className="size-9" />
          const inicio = mismoDia(d, desde)
          const fin = mismoDia(d, hasta)
          const extremo = inicio || fin
          const dentro = !!desde && !!hasta && d > desde && d < hasta
          const conBanda = !!desde && !!hasta && !mismoDia(desde, hasta)
          return (
            <span key={d.getDate()} className={cn('flex justify-center', dentro && 'bg-navy-soft', conBanda && inicio && 'rounded-l-full bg-navy-soft', conBanda && fin && 'rounded-r-full bg-navy-soft')}>
              <button
                type="button"
                onClick={() => onDia(d)}
                aria-label={fmtFecha(d)}
                aria-pressed={extremo}
                className={cn(
                  'num flex size-9 items-center justify-center rounded-full text-[13px] transition-colors',
                  extremo ? 'bg-navy font-bold text-white' : 'hover:bg-muted',
                  !extremo && mismoDia(d, hoyD) && 'font-bold text-green ring-1 ring-green',
                )}
              >
                {d.getDate()}
              </button>
            </span>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Calendario por mes: uno solo para una fecha y dos seguidos para un rango. El mes y el año se
 * escogen directo en las listas, sin tener que pasar mes por mes.
 */
export function CalendarioMeses({ visible, onVisible, seleccion, onDia, meses = 1 }: { visible: Date; onVisible: (d: Date) => void; seleccion: Rango; onDia: (d: Date) => void; meses?: 1 | 2 }) {
  const lista = meses === 2 ? [visible, moverMes(visible, 1)] : [visible]
  return (
    <div className="flex max-h-[80vh] flex-col gap-4 overflow-auto p-3 sm:flex-row">
      {lista.map((m, i) => (
        <div key={i} className={cn('w-[252px]', i === 1 && 'hidden sm:block')}>
          <div className="mb-2 flex items-center justify-between gap-1">
            {i === 0 ? (
              <button type="button" aria-label="Mes anterior" className={claseFlecha} onClick={() => onVisible(moverMes(visible, -1))}><ChevronLeft className="size-4" /></button>
            ) : <span className="size-8" />}
            <div className="flex items-center">
              <select aria-label="Mes" className={claseSelector} value={m.getMonth()} onChange={(e) => onVisible(new Date(m.getFullYear(), Number(e.target.value) - i, 1))}>
                {MESES.map((n, k) => <option key={n} value={k}>{n}</option>)}
              </select>
              <select aria-label="Año" className={cn(claseSelector, 'num')} value={m.getFullYear()} onChange={(e) => onVisible(new Date(Number(e.target.value), m.getMonth() - i, 1))}>
                {aniosDelSelector(m.getFullYear(), hoy().getFullYear()).map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            {i === lista.length - 1 ? (
              <button type="button" aria-label="Mes siguiente" className={claseFlecha} onClick={() => onVisible(moverMes(visible, 1))}><ChevronRight className="size-4" /></button>
            ) : meses === 2 ? (
              // En pantallas angostas solo se ve el primer mes: necesita su flecha.
              <button type="button" aria-label="Mes siguiente" className={cn(claseFlecha, 'sm:invisible')} onClick={() => onVisible(moverMes(visible, 1))}><ChevronRight className="size-4" /></button>
            ) : <span className="size-8" />}
          </div>
          <Mes visible={m} seleccion={seleccion} onDia={onDia} />
        </div>
      ))}
    </div>
  )
}
