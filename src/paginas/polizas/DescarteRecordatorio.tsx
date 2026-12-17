import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/button'
import { Input, SelectorSimple } from '@/components/ui/campos'
import { Dialogo } from '@/components/ui/dialogo'
import { estaDescartado, MARCA_DESCARTE, placasDeDescarte } from '@/datos/descarteLogica'
import { CLAVE_RUNT } from '@/datos/runt'
import { marcarDescarte } from '@/datos/runtGestion'
import { MOTIVOS, type Motivo } from '@/datos/runtGestionLogica'
import { CLAVE_SOAT } from '@/datos/soat'
import { CLAVE_VENCIMIENTOS, guardarSeguimiento, type Vencimiento } from '@/datos/vencimientos'
import { TEXTOS_SEGUIMIENTO } from '@/lib/novedades'
import { causaAmigable } from '@/lib/errores'
import { useSesion } from '@/lib/sesion'

/** "Descartar" o "Restaurar" un recordatorio desde Vencimientos. Cualquier usuario puede. */
export default function DescarteRecordatorio({ v }: { v: Vencimiento }) {
  const qc = useQueryClient()
  const usuarioId = useSesion()?.usuario.id
  const [abierto, setAbierto] = useState(false)
  const [motivo, setMotivo] = useState<Motivo | null>(null)
  const [nota, setNota] = useState('')
  const placas = placasDeDescarte(v)
  const descartado = estaDescartado(v)
  const motivos = (Object.keys(MOTIVOS) as Motivo[]).filter((m) => placas.length > 0 || m === 'NO_ASEGURADO' || m === 'OTRO')

  const guardar = useMutation({
    mutationFn: async (descartar: boolean) => {
      if (placas.length && v.clienteId != null) {
        for (const placa of placas) {
          await marcarDescarte({ placa, clienteId: v.clienteId, descartado: descartar, motivo: descartar ? motivo : null, nota: descartar ? nota.trim() || null : null, usuarioId: usuarioId! })
        }
      }
      // La técnico-mecánica no es un registro de Pólizas: no lleva seguimiento.
      if (!v.rtm) {
        const detalle = descartar ? `${MARCA_DESCARTE}${MOTIVOS[motivo!]}${nota.trim() ? ` · ${nota.trim()}` : ''}`.slice(0, 500) : null
        await guardarSeguimiento(v.polizaId, descartar ? 'N' : 'P', detalle, null)
      }
    },
    onSuccess: (_r, descartar) => {
      setAbierto(false)
      toast.success(!descartar ? 'Restaurado.' : v.rtm ? 'Descartado. Se restaura en SOAT/RTM, en "descartados".' : `Descartado. Lo ve en "${TEXTOS_SEGUIMIENTO ? 'No renovar' : 'No renueva'}" y desde ahí se puede restaurar.`)
      for (const queryKey of [CLAVE_VENCIMIENTOS, CLAVE_SOAT, CLAVE_RUNT]) void qc.invalidateQueries({ queryKey })
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo guardar')),
  })

  if (usuarioId == null) return null
  if (descartado) {
    return (
      <Boton variante="secundario" tamano="sm" cargando={guardar.isPending} onClick={() => guardar.mutate(false)}>
        <RotateCcw /> Restaurar
      </Boton>
    )
  }
  return (
    <>
      <Boton variante="fantasma" tamano="sm" onClick={() => setAbierto(true)}>
        <Ban /> {TEXTOS_SEGUIMIENTO ? 'Descartar recordatorio' : 'Descartar'}
      </Boton>
      {abierto && (
        <Dialogo
          abierto
          ancho="md"
          onCerrar={() => setAbierto(false)}
          titulo="Descartar recordatorio"
          descripcion={`${v.nombreCliente ?? 'Sin cliente'}${v.bien ? ` · ${v.bien}` : ''}. No se borra: se puede restaurar.`}
          pie={
            <>
              <Boton variante="fantasma" onClick={() => setAbierto(false)}>Cancelar</Boton>
              <Boton cargando={guardar.isPending} disabled={!motivo} onClick={() => guardar.mutate(true)}>Descartar</Boton>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <SelectorSimple valor={motivo} onCambio={setMotivo} opciones={motivos.map((m) => ({ valor: m, etiqueta: MOTIVOS[m] }))} vacio="¿Por qué se descarta?" />
            <Input placeholder="Nota (opcional)" aria-label="Nota" maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} />
          </div>
        </Dialogo>
      )}
    </>
  )
}
