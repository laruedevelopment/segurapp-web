import { CarFront } from 'lucide-react'
import FichaRunt from '@/components/FichaRunt'
import { SeccionTarjeta } from '@/components/ui/basicos'
import { useRunt } from '@/datos/runt'
import { extraerPlacas } from '@/lib/placa'
import { Boton } from '@/components/ui/button'
import { useSeccionAbierta } from './useSeccionAbierta'

/** En la póliza: la ficha del RUNT de sus placas, si ya se consultaron (aquí no se gasta cupo). */
export default function RuntDePoliza({ bien, ocultable }: { bien: string; ocultable?: boolean }) {
  const [abierta, alternar] = useSeccionAbierta('runt')
  const fichas = useRunt(extraerPlacas(bien).slice(0, 12))
  if (!fichas.data?.length) return null
  return (
    <SeccionTarjeta
      titulo={`Vehículo según el RUNT${ocultable ? ` · ${fichas.data.map((r) => r.placa).join(', ')}` : ''}`}
      icono={<CarFront />}
      className={ocultable && !abierta ? '[&>div:first-child]:mb-0' : undefined}
      acciones={
        ocultable && (
          <Boton variante="secundario" tamano="sm" aria-expanded={abierta} onClick={alternar}>
            {abierta ? 'Ocultar' : 'Mostrar'}
          </Boton>
        )
      }
    >
      <div className={ocultable && !abierta ? 'hidden' : 'flex flex-col gap-4'}>
        {fichas.data.map((r) => (
          <div key={r.placa}>
            <div className="num mb-1.5 text-[13px] font-bold">{r.placa}</div>
            <FichaRunt r={r} />
          </div>
        ))}
      </div>
    </SeccionTarjeta>
  )
}
