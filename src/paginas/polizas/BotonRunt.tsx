import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { toast } from 'sonner'
import FichaRunt from '@/components/FichaRunt'
import { Boton } from '@/components/ui/button'
import { CargaEstimada } from '@/components/ui/progreso'
import { CLAVE_RUNT, consultarRunt, type VehiculoRunt } from '@/datos/runt'
import { CLAVE_SOAT } from '@/datos/soat'
import { causaAmigable } from '@/lib/errores'
import { useMostrarResultadoRunt } from './resultadoRuntContexto'
import { RUNT_ACTUAL, TEXTOS_RUNT } from '@/lib/novedades'
import { avisoReutilizado } from '@/datos/runtActualLogica'
import { aFecha, fmtFecha } from '@/lib/fechas'

/** Consultar un vehículo en el RUNT (pide confirmación: gasta cupo) y ver su ficha. Solo administrador. */
export default function BotonRunt({ polizaId, placa, ficha }: { polizaId: number; placa: string; ficha: VehiculoRunt | undefined }) {
  const qc = useQueryClient()
  const mostrar = useMostrarResultadoRunt()
  const [confirmando, setConfirmando] = useState(false)
  const [abierta, setAbierta] = useState(false)
  const consulta = useMutation({
    mutationFn: () => consultarRunt(polizaId, placa, undefined, RUNT_ACTUAL),
    onSuccess: ({ registro, guardado, recordatorio }) => {
      if (mostrar) mostrar({ placa, registro, guardado, recordatorio })
      else {
        setAbierta(true)
        if (guardado) toast.info(RUNT_ACTUAL ? avisoReutilizado(registro.consultado_en, new Date()) : 'Ya estaba consultado hace poco: no se gastó cupo.')
        else if (registro.encontrado) toast.success('Vehículo consultado en el RUNT.')
        else toast.warning('El RUNT no encontró el vehículo con el documento de este cliente.')
      }
      void qc.invalidateQueries({ queryKey: CLAVE_RUNT })
      void qc.invalidateQueries({ queryKey: CLAVE_SOAT })
    },
    onError: (e) => {
      toast.error(causaAmigable(e, 'No se pudo consultar el RUNT'))
      void qc.invalidateQueries({ queryKey: CLAVE_RUNT })
    },
    onSettled: () => setConfirmando(false),
  })
  const resultado = ficha ?? consulta.data?.registro
  return (
    <div className="mt-3 border-t border-line pt-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {resultado && (
          <>
            <span className="text-[12.5px] text-ink-soft">RUNT consultado el {fmtFecha(aFecha(resultado.consultado_en))}{resultado.encontrado ? '' : ' · no encontrado'}</span>
            <Boton variante="fantasma" tamano="sm" onClick={() => setAbierta((a) => !a)} aria-expanded={abierta}>{abierta ? 'Ocultar ficha' : 'Ver ficha'}</Boton>
          </>
        )}
        <span className="ml-auto" />
        {confirmando ? (
          <>
            <span className="text-[12.5px] font-semibold">Puede gastar 1 consulta del cupo.</span>
            <Boton tamano="sm" cargando={consulta.isPending} onClick={() => consulta.mutate()}>Confirmar</Boton>
            <Boton variante="fantasma" tamano="sm" disabled={consulta.isPending} onClick={() => setConfirmando(false)}>Cancelar</Boton>
          </>
        ) : (
          <Boton variante="secundario" tamano="sm" onClick={() => setConfirmando(true)}>
            <Search />
            {resultado ? (TEXTOS_RUNT ? 'Consultar RUNT de nuevo' : 'Consultar de nuevo') : 'Consultar RUNT'}
          </Boton>
        )}
      </div>
      {consulta.isPending && <div className="mt-2"><CargaEstimada titulo={`Consultando ${placa} en el RUNT…`} esperado={20} /></div>}
      {abierta && resultado && <div className="mt-2.5"><FichaRunt r={resultado} /></div>}
    </div>
  )
}
