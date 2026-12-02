import { CarFront } from 'lucide-react'
import FichaRunt from '@/components/FichaRunt'
import { SeccionTarjeta } from '@/components/ui/basicos'
import { useRunt } from '@/datos/runt'
import { extraerPlacas } from '@/lib/placa'

/** En la póliza: la ficha del RUNT de sus placas, si ya se consultaron (aquí no se gasta cupo). */
export default function RuntDePoliza({ bien }: { bien: string }) {
  const fichas = useRunt(extraerPlacas(bien).slice(0, 12))
  if (!fichas.data?.length) return null
  return (
    <SeccionTarjeta titulo="Vehículo según el RUNT" icono={<CarFront />}>
      <div className="flex flex-col gap-4">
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
