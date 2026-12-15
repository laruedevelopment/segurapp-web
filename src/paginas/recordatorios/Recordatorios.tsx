import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { BellPlus, Check, Pencil, Phone, RotateCcw, Search, Undo2, X } from 'lucide-react'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Cargando, Etiqueta, MensajeError, Tarjeta, Vacio } from '@/components/ui/basicos'
import { Input } from '@/components/ui/campos'
import { Boton } from '@/components/ui/button'
import {
  CLAVE_RECORDATORIOS,
  cambiarEstadoRecordatorioOferta,
  useRecordatoriosOferta,
} from '@/datos/recordatoriosOferta'
import {
  NOMBRE_ESTADO_RECORDATORIO,
  conteoPorEstado,
  filtrarRecordatorios,
  ordenarRecordatorios,
  situacion,
  textoPlazo,
  type EstadoRecordatorio,
  type RecordatorioOferta,
} from '@/datos/recordatoriosOfertaLogica'
import { Chip } from '@/components/ui/basicos'
import { aFecha, aISO, fmtFecha, hoy } from '@/lib/fechas'
import DialogoRecordatorio from './DialogoRecordatorio'
import { mensajeAmigable } from '@/lib/errores'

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
                      {r.poliza_id && (
                        <Link to={`/polizas/${r.poliza_id}`} className="text-[13px] text-navy hover:underline">
                          Viene de la póliza {r.poliza_id}
                        </Link>
                      )}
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
      {editando && <DialogoRecordatorio recordatorio={editando === 'nuevo' ? null : editando} onCerrar={() => setEditando(null)} />}
    </>
  )
}
