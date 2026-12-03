import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { CarFront, ChevronRight } from 'lucide-react'
import { CLAVE_SOAT, listarSoatVehiculos } from '@/datos/soat'
import { contarPorEstado, type EstadoSoat } from '@/datos/soatLogica'
import { useGestionRunt } from '@/datos/runtGestion'
import { separarDescartados } from '@/datos/runtGestionLogica'
import { guardarSesion } from '@/lib/estadoSesion'
import { DESCARTAR_TODOS, SOAT_RTM } from '@/lib/novedades'
import { esAdmin, useSesion } from '@/lib/sesion'
import { cn } from '@/lib/utils'

const PASTILLAS: { e: EstadoSoat; etiqueta: string; clase: string; barra: string }[] = [
  { e: 'sin', etiqueta: 'sin SOAT', clase: 'bg-danger text-white', barra: 'bg-danger' },
  { e: 'vencido', etiqueta: 'vencidos', clase: 'bg-danger-soft text-danger', barra: 'bg-[#d9715c]' },
  { e: 'porVencer', etiqueta: 'por vencer', clase: 'bg-warning-soft text-warning-ink', barra: 'bg-warning' },
  { e: 'vigente', etiqueta: 'vigentes', clase: 'bg-green-soft text-green-ink', barra: 'bg-green' },
]

/** La pantalla de SOAT abre con ese estado y sin búsquedas ni listas que hubieran quedado de antes. */
function prepararSoat(estado: EstadoSoat | null) {
  guardarSesion('soat.estado', estado)
  guardarSesion('soat.q', '')
  guardarSesion('soat.vista', null)
  guardarSesion('soat.todoRiesgo', false)
}

/** Tarjeta de Inicio: cómo está el SOAT de los vehículos asegurados; cada color lleva a su lista. */
export default function TarjetaSoat() {
  const admin = esAdmin(useSesion()?.usuario)
  const consulta = useQuery({ queryKey: CLAVE_SOAT, queryFn: listarSoatVehiculos, staleTime: 5 * 60_000 })
  // Los descartados no cuentan, igual que en la pantalla de SOAT.
  const gestiones = useGestionRunt(admin || DESCARTAR_TODOS ? (consulta.data ?? []).map((f) => f.placa) : [])
  const n = consulta.data && contarPorEstado(separarDescartados(consulta.data, gestiones.data ?? []).activas)
  const total = n ? PASTILLAS.reduce((s, p) => s + n[p.e], 0) : 0
  const porAtender = n ? n.sin + n.vencido + n.porVencer : 0
  const urgentes = n ? n.sin + n.vencido : 0
  const conDatos = n ? PASTILLAS.filter((p) => n[p.e] > 0) : []

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition-shadow hover:shadow-md">
      <Link to="/polizas/soat" onClick={() => prepararSoat(null)} className="group flex items-center gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning [&_svg]:size-6">
          <CarFront />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{SOAT_RTM ? 'SOAT/RTM' : 'SOAT'}</div>
          <div className="text-[13px] text-ink-soft">
            {consulta.isError && !n ? 'No se pudo calcular; abra la pantalla de SOAT' : !n ? 'Revisando los vehículos…' : porAtender === 0 ? 'Nada por atender' : `${porAtender} por atender`}
          </div>
        </div>
        {urgentes > 0 && (
          <span className="rounded-full bg-danger px-2.5 py-0.5 text-xs font-semibold text-white" title="Sin SOAT registrado o vencido">
            {urgentes}
          </span>
        )}
        <ChevronRight className="size-5 text-ink-soft transition-transform group-hover:translate-x-0.5" />
      </Link>
      {n && total > 0 && (
        <>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {conDatos.map((p) => (
              <Link key={p.e} to="/polizas/soat" onClick={() => prepararSoat(p.e)} tabIndex={-1} className={cn('h-full transition-opacity hover:opacity-80', p.barra)} style={{ width: `${(n[p.e] / total) * 100}%` }} />
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {conDatos.map((p) => (
              <Link key={p.e} to="/polizas/soat" onClick={() => prepararSoat(p.e)} className={cn('rounded-full px-3 py-1 text-[12.5px] font-semibold transition-transform hover:scale-105', p.clase)}>
                {n[p.e]} {p.etiqueta}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
