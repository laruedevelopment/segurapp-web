import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Buscador } from '@/components/ui/buscador'
import { Boton } from '@/components/ui/button'
import { AreaTexto, Campo, Input } from '@/components/ui/campos'
import { Dialogo } from '@/components/ui/dialogo'
import { InputFecha } from '@/components/ui/fecha'
import { buscarClientes } from '@/datos/catalogos'
import { CLAVE_RECORDATORIOS, crearRecordatorioOferta, editarRecordatorioOferta } from '@/datos/recordatoriosOferta'
import { errorRecordatorio, type RecordatorioOferta } from '@/datos/recordatoriosOfertaLogica'
import { aFecha, hoy, sumarAnios } from '@/lib/fechas'
import { mensajeAmigable } from '@/lib/errores'
import type { Cliente } from '@/lib/tipos'

type ClienteSel = Pick<Cliente, 'id' | 'nombre_cliente' | 'doc_cliente'>

/** Datos ya puestos al crear un recordatorio desde otro lugar (por ejemplo, desde una póliza). */
export interface PropuestaRecordatorio {
  cliente: ClienteSel
  polizaId?: number | null
  queOfrecer?: string
  fecha?: Date | null
  nota?: string
}

/** Crea un recordatorio (nuevo, con o sin propuesta) o edita uno pendiente. Al guardar refresca las listas. */
export default function DialogoRecordatorio({
  recordatorio,
  propuesta,
  onCerrar,
  onGuardado,
}: {
  recordatorio: RecordatorioOferta | null
  propuesta?: PropuestaRecordatorio
  onCerrar: () => void
  onGuardado?: () => void
}) {
  const qc = useQueryClient()
  const [cliente, setCliente] = useState<ClienteSel | null>(
    recordatorio
      ? { id: recordatorio.cliente_id, nombre_cliente: recordatorio.nombre_cliente ?? `Cliente ${recordatorio.cliente_id}`, doc_cliente: null }
      : (propuesta?.cliente ?? null),
  )
  const [que, setQue] = useState(recordatorio?.que_ofrecer ?? propuesta?.queOfrecer ?? '')
  // Sin fecha propuesta se pone dentro de un año: el caso típico es un seguro regalado por un año.
  const [fecha, setFecha] = useState<Date | null>(
    recordatorio ? aFecha(recordatorio.fecha) : propuesta?.fecha !== undefined ? propuesta.fecha : sumarAnios(hoy(), 1),
  )
  const [nota, setNota] = useState(recordatorio?.nota ?? propuesta?.nota ?? '')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const guardar = async () => {
    const problema = errorRecordatorio(cliente?.id ?? null, que, fecha)
    if (problema) {
      setError(problema)
      return
    }
    setGuardando(true)
    setError(null)
    try {
      if (recordatorio) await editarRecordatorioOferta(recordatorio.id, { queOfrecer: que.trim(), fecha: fecha!, nota: nota.trim() })
      else await crearRecordatorioOferta({ clienteId: cliente!.id, queOfrecer: que.trim(), fecha: fecha!, nota: nota.trim(), polizaId: propuesta?.polizaId ?? null })
      toast.success(recordatorio ? 'Recordatorio actualizado.' : 'Recordatorio creado.')
      await qc.invalidateQueries({ queryKey: CLAVE_RECORDATORIOS })
      onGuardado?.()
      onCerrar()
    } catch (e) {
      setError(mensajeAmigable(e, 'guardar el recordatorio'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Dialogo
      abierto
      onCerrar={onCerrar}
      titulo={recordatorio ? 'Editar recordatorio' : 'Nuevo recordatorio'}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton cargando={guardando} onClick={guardar}>
            Guardar
          </Boton>
        </>
      }
    >
      <div className="space-y-3">
        <Campo etiqueta="Cliente" obligatorio>
          {recordatorio || propuesta ? (
            <div className="rounded-[10px] bg-muted px-3 py-2">{cliente?.nombre_cliente}</div>
          ) : (
            <Buscador<ClienteSel>
              valor={cliente}
              onCambio={setCliente}
              buscar={(q) => buscarClientes(q, 30)}
              etiqueta={(c) => c.nombre_cliente}
              detalle={(c) => c.doc_cliente ?? ''}
              clave={(c) => c.id}
              placeholder="Nombre, documento o teléfono…"
              permitirVacio={false}
            />
          )}
        </Campo>
        <Campo etiqueta="Qué se le va a ofrecer" obligatorio ayuda="Por ejemplo: renovar el todo riesgo, seguro de hogar, SOAT de la moto.">
          <Input maxLength={120} value={que} onChange={(e) => setQue(e.target.value)} />
        </Campo>
        <Campo etiqueta="Fecha del recordatorio" obligatorio>
          <InputFecha valor={fecha} onCambio={setFecha} />
        </Campo>
        <Campo etiqueta="Nota">
          <AreaTexto rows={3} maxLength={1000} value={nota} onChange={(e) => setNota(e.target.value)} />
        </Campo>
        {error && <div className="rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</div>}
      </div>
    </Dialogo>
  )
}
