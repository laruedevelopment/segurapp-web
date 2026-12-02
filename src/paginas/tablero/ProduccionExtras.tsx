import { useMemo, useState } from 'react'
import { Chip } from '@/components/ui/basicos'
import { SIN_RANGO } from '@/paginas/reportes/calculos'
import { DashColors } from '@/paginas/dashboard/colores'
import { clTd, clTh } from '@/paginas/dashboard/estilos'
import { MESES_12, fmtEntero, fmtPesosCompacto } from '@/paginas/dashboard/formato'
import { DashCard, GraficoColumnas, SinDatos } from '@/paginas/dashboard/graficos'
import { cn } from '@/lib/utils'
import type { PropsTab } from './comun'
import { cruceAsegRamo, filtrarTablero, porMesInicio, type Medida } from './logica'

/** Mes a mes: el año elegido contra el anterior (con los demás filtros, sin los de fecha de inicio). */
export function ComparacionMensual({ todas, filtros, hoy }: Pick<PropsTab, 'todas' | 'filtros' | 'hoy'>) {
  const anio = filtros.anios.length === 1 ? filtros.anios[0] : hoy.getFullYear()
  const [que, setQue] = useState<'prima' | 'registros'>('prima')
  const base = useMemo(() => filtrarTablero(todas, { ...filtros, anios: [], meses: [], fini: SIN_RANGO }, hoy), [todas, filtros, hoy])
  const actual = useMemo(() => porMesInicio(base, anio), [base, anio])
  const previo = useMemo(() => porMesInicio(base, anio - 1), [base, anio])
  return (
    <DashCard
      titulo={`${que === 'prima' ? 'Prima' : 'Pólizas'} por mes: ${anio} contra ${anio - 1}`}
      subtitulo="Por mes de inicio de vigencia. Elija un año en «Inicio (año/mes)» para cambiarlo."
      accion={
        <div className="flex gap-1.5">
          <Chip activo={que === 'prima'} onClick={() => setQue('prima')}>Prima</Chip>
          <Chip activo={que === 'registros'} onClick={() => setQue('registros')}>Pólizas</Chip>
        </div>
      }
    >
      <GraficoColumnas
        titulo={`Comparación mensual ${anio} contra ${anio - 1}`}
        etiquetas={[...MESES_12]}
        series={[
          { nombre: String(anio - 1), valores: previo[que], color: DashColors.comparacion },
          { nombre: String(anio), valores: actual[que], color: DashColors.real },
        ]}
        formato={que === 'prima' ? fmtPesosCompacto : fmtEntero}
      />
    </DashCard>
  )
}

/** Aseguradora × ramo: los 8 mayores de cada eje. Tocar una celda filtra por ambos. */
export function CruceAsegRamo({ filas, medida, cambiar }: Pick<PropsTab, 'filas' | 'cambiar'> & { medida: Medida }) {
  const c = useMemo(() => cruceAsegRamo(filas, medida), [filas, medida])
  const max = Math.max(1, ...c.celdas.flat())
  const fmt = medida === 'registros' ? fmtEntero : fmtPesosCompacto
  return (
    <DashCard titulo="Aseguradora × ramo" subtitulo="Los 8 mayores de cada eje. Toque una celda para filtrar por ambos.">
      {c.aseg.length === 0 ? (
        <SinDatos />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr>
                <th className={clTh} />
                {c.ramo.map((r) => <th key={r} className={cn(clTh, 'max-w-[110px] truncate text-right')} title={r}>{r}</th>)}
              </tr>
            </thead>
            <tbody>
              {c.aseg.map((a, i) => (
                <tr key={a}>
                  <td className={cn(clTd, 'max-w-[180px] truncate font-semibold')} title={a}>{a}</td>
                  {c.ramo.map((r, j) => {
                    const v = c.celdas[i][j]
                    return (
                      <td key={r} className={cn(clTd, 'p-0 text-right')}>
                        {v > 0 && (
                          <button type="button" className="num w-full px-2 py-1.5 text-right hover:underline" style={{ background: `rgba(30,111,217,${0.06 + 0.3 * (v / max)})` }} onClick={() => cambiar({ aseg: [a], ramo: [r] })}>
                            {fmt(v)}
                          </button>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashCard>
  )
}
