import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { ClipboardList, ListChecks, ShieldCheck } from 'lucide-react'
import { CLAVE_CASOS, contarCasosPendientes } from '@/datos/casos'
import { DashColors } from '@/paginas/dashboard/colores'
import { fmtEntero } from '@/paginas/dashboard/formato'
import { Alerta, DashCard } from '@/paginas/dashboard/graficos'
import type { FilaReporte } from '@/paginas/reportes/calculos'
import { calidadDatos } from './logica'

/** Casos por revisar y datos por completar (lo que antes estaba en el Dashboard gerencial). */
export function AtencionResumen({ filas }: { filas: FilaReporte[] }) {
  const navigate = useNavigate()
  const casos = useQuery({ queryKey: [...CLAVE_CASOS, 'contador'], queryFn: contarCasosPendientes, staleTime: 5 * 60_000, retry: false })
  const c = calidadDatos(filas)
  return (
    <DashCard titulo="Atención" subtitulo="Lo que requiere una acción">
      <div>
        {(casos.data ?? 0) > 0 && (
          <Alerta icono={<ClipboardList />} color={DashColors.alerta} titulo={`${casos.data} casos por revisar`} detalle="Pagos, pólizas o comisiones dudosas." onTap={() => navigate('/casos')} />
        )}
        <Alerta
          icono={c.problemas === 0 ? <ShieldCheck /> : <ListChecks />}
          color={c.problemas === 0 ? DashColors.bueno : DashColors.alerta}
          titulo={c.problemas === 0 ? 'Datos completos' : `Calidad de datos: ${fmtEntero(c.problemas)} campos por completar`}
          detalle={
            c.problemas === 0
              ? 'Todas las pólizas filtradas tienen asesor, ramo, cliente, prima y vencimiento.'
              : `Sin asesor ${fmtEntero(c.sinAsesor)} · sin ramo ${fmtEntero(c.sinRamo)} · sin vencimiento ${fmtEntero(c.sinVencimiento)} · sin prima ${fmtEntero(c.sinPrima)} · sin cliente ${fmtEntero(c.sinCliente)}.`
          }
        />
      </div>
    </DashCard>
  )
}
