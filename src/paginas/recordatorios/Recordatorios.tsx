import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { BellPlus, Check, Pencil, Phone, RotateCcw, Search, Undo2, X } from 'lucide-react'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Cargando, Etiqueta, MensajeError, Tarjeta, Vacio } from '@/components/ui/basicos'
import { Buscador } from '@/components/ui/buscador'
import { Boton } from '@/components/ui/button'
import { AreaTexto, Campo, Input } from '@/components/ui/campos'
import { Dialogo } from '@/components/ui/dialogo'
import { InputFecha } from '@/components/ui/fecha'
import { buscarClientes } from '@/datos/catalogos'
import {
  CLAVE_RECORDATORIOS,
  cambiarEstadoRecordatorioOferta,
  crearRecordatorioOferta,
  editarRecordatorioOferta,
  useRecordatoriosOferta,
} from '@/datos/recordatoriosOferta'
import {
  NOMBRE_ESTADO_RECORDATORIO,
  conteoPorEstado,
  errorRecordatorio,
  filtrarRecordatorios,
  ordenarRecordatorios,
  situacion,
  textoPlazo,
  type EstadoRecordatorio,
  type RecordatorioOferta,
} from '@/datos/recordatoriosOfertaLogica'
import { Chip } from '@/components/ui/basicos'
import { aFecha, aISO, fmtFecha, hoy, sumarAnios } from '@/lib/fechas'
import { mensajeAmigable } from '@/lib/errores'
import type { Cliente } from '@/lib/tipos'

export default function Recordatorios() {
  const qc = useQueryClient()
  const consulta = useRecordatoriosOferta()
  const [estado, setEstado] = useState<EstadoRecordatorio>('P')
  const [texto, setTexto] = useState('')
  const [editando, setEditando] = useState<RecordatorioOferta | 'nuevo' | null>(null)

  const todos = consulta.data ?? []
  const conteo = useMemo(() => conteoPorEstado(todos), [todos])
  const hoyISO = aISO(hoy()) ?? ''
  const visibles = useMemo(() => ordenarRecordatorios(filtrarRecordatorios(todos, estado, texto), estado), [todos, estado, texto])
  const vencidos = useMemo(() => todos.filter((r) => r.estado === 'P' && situacion(r.fecha, hoyISO) !== 'proximo').length, [todos, hoyISO])

  const refrescar = () => qc.invalidateQueries({ queryKey: CLAVE_RECORDATORIOS })
  const cambiar = async (r: RecordatorioOferta, nuevo: EstadoRecordatorio, aviso: string) => {
    try {
      await cambiarEstadoRecordatorioOferta(r.id, nuevo)
      toast.success(aviso)
      await refrescar()
    } catch (e) {
      toast.error(mensajeAmigable(e, 'cambiar el recordatorio'))
    }
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Recordatorios"
        subtitulo={
          consulta.isSuccess
            ? vencidos > 0
              ? `${vencidos} por atender hoy o atrasados · ${conteo.P} pendientes en total`
              : `${conteo.P} pendientes`
            : undefined
        }
        acciones={
          <Boton onClick={() => setEditando('nuevo')}>
            <BellPlus />
            Nuevo recordatorio
          </Boton>
        }
      />
      <Contenido>
        <p className="mb-4 max-w-3xl text-[13px] text-ink-soft">
          Para acordarse de ofrecerle un seguro a un cliente más adelante (por ejemplo, un todo riesgo que se le regaló y vence en un año). No son
          pólizas: no cuentan en el Tablero ni en las cifras.
        </p>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(['P', 'H', 'D'] as EstadoRecordatorio[]).map((e) => (
            <Chip key={e} activo={estado === e} fuerte onClick={() => setEstado(e)}>
              {NOMBRE_ESTADO_RECORDATORIO[e]} ({conteo[e]})
            </Chip>
          ))}
          <div className="relative ml-auto w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" />
            <Input className="pl-9" aria-label="Buscar recordatorios" placeholder="Cliente, qué ofrecer o nota" value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
        </div>

        {consulta.isLoading ? (
          <Cargando />
        ) : consulta.isError ? (
          <MensajeError error={mensajeAmigable(consulta.error, 'cargar los recordatorios')} />
        ) : visibles.length === 0 ? (
          <Vacio
            titulo={texto ? 'Ningún recordatorio coincide con la búsqueda' : estado === 'P' ? 'No hay recordatorios pendientes' : `No hay recordatorios ${NOMBRE_ESTADO_RECORDATORIO[estado].toLowerCase()}`}
            detalle={estado === 'P' && !texto ? 'Cree uno con «Nuevo recordatorio».' : undefined}
          />
        ) : (
          <ul className="space-y-2">
            {visibles.map((r) => {
              const s = situacion(r.fecha, hoyISO)
              return (
                <li key={r.id}>
                  <Tarjeta className="flex flex-wrap items-start gap-x-4 gap-y-2 p-3">
                    <div className="w-36 shrink-0">
                      <div className="num font-semibold">{fmtFecha(aFecha(r.fecha))}</div>
                      {r.estado === 'P' ? (
                        <Etiqueta tono={s === 'vencido' ? 'peligro' : s === 'hoy' ? 'alerta' : 'neutro'}>{textoPlazo(r.fecha, hoyISO)}</Etiqueta>
                      ) : (
                        <Etiqueta tono={r.estado === 'H' ? 'verde' : 'neutro'}>{r.estado === 'H' ? 'Hecho' : 'Descartado'}</Etiqueta>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 basis-64">
                      <div className="font-semibold">{r.nombre_cliente ?? `Cliente ${r.cliente_id}`}</div>
                      <div className="text-ink">Ofrecer: {r.que_ofrecer}</div>
                      {r.nota && <div className="mt-0.5 text-[13px] whitespace-pre-line text-ink-soft">{r.nota}</div>}
                      {r.tel_cliente && (
                        <a href={`tel:${r.tel_cliente}`} className="mt-1 inline-flex items-center gap-1 text-[13px] text-navy hover:underline">
                          <Phone className="size-3.5" />
                          {r.tel_cliente}
                        </a>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {r.estado === 'P' ? (
                        <>
                          <Boton tamano="sm" variante="verde" onClick={() => cambiar(r, 'H', 'Marcado como hecho.')}>
                            <Check />
                            Ya se ofreció
                          </Boton>
                          <Boton tamano="sm" variante="secundario" onClick={() => setEditando(r)}>
                            <Pencil />
                            Editar
                          </Boton>
                          <Boton tamano="sm" variante="fantasma" onClick={() => cambiar(r, 'D', 'Recordatorio descartado.')}>
                            <X />
                            Descartar
                          </Boton>
                        </>
                      ) : (
                        <Boton tamano="sm" variante="secundario" onClick={() => cambiar(r, 'P', 'Recordatorio reabierto.')}>
                          {r.estado === 'D' ? <Undo2 /> : <RotateCcw />}
                          Reabrir
                        </Boton>
                      )}
                    </div>
                  </Tarjeta>
                </li>
              )
            })}
          </ul>
        )}
      </Contenido>
      {editando && (
        <DialogoRecordatorio
          recordatorio={editando === 'nuevo' ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardado={async () => {
            setEditando(null)
            await refrescar()
          }}
        />
      )}
    </>
  )
}

function DialogoRecordatorio({
  recordatorio,
  onCerrar,
  onGuardado,
}: {
  recordatorio: RecordatorioOferta | null
  onCerrar: () => void
  onGuardado: () => void | Promise<void>
}) {
  const [cliente, setCliente] = useState<Pick<Cliente, 'id' | 'nombre_cliente' | 'doc_cliente'> | null>(
    recordatorio ? { id: recordatorio.cliente_id, nombre_cliente: recordatorio.nombre_cliente ?? `Cliente ${recordatorio.cliente_id}`, doc_cliente: null } : null,
  )
  const [que, setQue] = useState(recordatorio?.que_ofrecer ?? '')
  // Sin fecha escrita se propone dentro de un año: el caso típico es un seguro regalado por un año.
  const [fecha, setFecha] = useState<Date | null>(recordatorio ? aFecha(recordatorio.fecha) : sumarAnios(hoy(), 1))
  const [nota, setNota] = useState(recordatorio?.nota ?? '')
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
      else await crearRecordatorioOferta({ clienteId: cliente!.id, queOfrecer: que.trim(), fecha: fecha!, nota: nota.trim() })
      toast.success(recordatorio ? 'Recordatorio actualizado.' : 'Recordatorio creado.')
      await onGuardado()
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
          {recordatorio ? (
            <div className="rounded-[10px] bg-muted px-3 py-2">{cliente?.nombre_cliente}</div>
          ) : (
            <Buscador<Pick<Cliente, 'id' | 'nombre_cliente' | 'doc_cliente'>>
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
