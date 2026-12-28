import { useState } from 'react'
import { ANULADAS_EN_CONSULTAS } from '@/lib/novedades'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ExternalLink, FileDown } from 'lucide-react'
import { toast } from 'sonner'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Aviso, Cargando, Chip, Etiqueta, MensajeError, Tarjeta, Vacio } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Input } from '@/components/ui/campos'
import { useConfirmar } from '@/components/ui/dialogo'
import { useNivel } from '@/datos/permisos'
import { listarPolizasDeCliente } from '@/datos/polizas'
import { anularSarlaft, CLAVE_SARLAFT, clientesPorDocumento, guardarEnlaceSarlaft, historialSarlaft } from '@/datos/sarlaft'
import { avisosSarlaft, documentosDe, enlaceValido, esJuridica, ESTADOS, estadoSarlaft, filasDe, seccionesDe, type CampoSarlaft, type Sarlaft, type ValorDato } from '@/datos/sarlaftLogica'
import { causaAmigable, mensajeAmigable } from '@/lib/errores'
import { aFecha, aISO, fmtFecha, hoy } from '@/lib/fechas'
import { ENLACE_PDF, SARLAFT_EDITABLE, SARLAFT_JURIDICA } from '@/lib/novedades'
import RevisarSarlaft from './RevisarSarlaft'
import { fmtDinero, fmtDoc } from '@/lib/numeros'

function mostrar(c: CampoSarlaft, v: ValorDato) {
  if (c.t === 'sino') return v ? 'Sí' : 'No'
  if (c.t === 'dinero') return fmtDinero(Number(v))
  if (c.t === 'fecha') return fmtFecha(aFecha(String(v)))
  return String(v)
}

function Enlace({ s, editar }: { s: Sarlaft; editar: boolean }) {
  const qc = useQueryClient()
  const [cambiando, setCambiando] = useState(false)
  const [texto, setTexto] = useState(s.enlace ?? '')
  const guardar = useMutation({
    mutationFn: () => guardarEnlaceSarlaft(s.id, texto.trim() || null),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: CLAVE_SARLAFT })
      setCambiando(false)
      toast.success('Enlace guardado.')
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo guardar')),
  })
  if (cambiando) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Input type="url" className="max-w-md flex-1" placeholder="https://" aria-label="Enlace al PDF" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Boton tamano="sm" cargando={guardar.isPending} disabled={!enlaceValido(texto)} onClick={() => guardar.mutate()}>Guardar</Boton>
        <Boton tamano="sm" variante="fantasma" onClick={() => setCambiando(false)}>Cancelar</Boton>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Solo se abre si es https (la base también lo exige). */}
      {s.enlace && enlaceValido(s.enlace) && (
        <a href={s.enlace} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:bg-muted">
          <ExternalLink className="size-4" /> Abrir el PDF
        </a>
      )}
      {editar && <Boton tamano="sm" variante="fantasma" onClick={() => setCambiando(true)}>{s.enlace ? 'Cambiar enlace' : 'Agregar enlace al PDF'}</Boton>}
    </div>
  )
}

/** Los datos de una persona según su SARLAFT, junto a sus pólizas vigentes. */
export default function FichaSarlaft() {
  const doc = (useParams().doc ?? '').toUpperCase()
  const qc = useQueryClient()
  const confirmar = useConfirmar()
  const nivel = useNivel('sarlaft')
  const puedeVer = nivel === 'V' || nivel === 'E'
  const consulta = useQuery({ queryKey: [...CLAVE_SARLAFT, 'doc', doc], queryFn: () => historialSarlaft(doc), enabled: puedeVer })
  const docs = documentosDe(doc, consulta.data?.[0]?.datos ?? {})
  const clientes = useQuery({ queryKey: [...CLAVE_SARLAFT, 'cliente', ...docs], queryFn: () => clientesPorDocumento(docs), enabled: puedeVer && !consulta.isPending })
  const cliente = clientes.data?.[0]
  const polizas = useQuery({ queryKey: ['sarlaft-polizas', cliente?.id], queryFn: () => listarPolizasDeCliente(cliente!.id), enabled: !!cliente })
  const [elegido, setElegido] = useState<number | null>(null)
  const [editando, setEditando] = useState(false)
  const [generando, setGenerando] = useState(false)
  async function generarPdf() {
    if (!s) return
    setGenerando(true)
    try {
      // La librería del PDF es pesada: solo se baja cuando se pide.
      const { descargarSarlaft } = await import('@/lib/sarlaftPdf')
      await descargarSarlaft({ ...s.datos, fecha_diligenciamiento: s.fecha_diligenciamiento }, `SARLAFT ${s.nombre}.pdf`, { tipoSolicitud: 'Actualización' })
    } catch (e) {
      toast.error(causaAmigable(e, 'No se pudo generar el PDF'))
    } finally {
      setGenerando(false)
    }
  }

  const validos = (consulta.data ?? []).filter((x) => !x.anulado)
  const s = validos.find((x) => x.id === elegido) ?? validos[0]
  const hoyISO = aISO(hoy())!
  const vigentes = (polizas.data ?? []).filter((p) => (p.ffin_poliza ?? '') >= hoyISO && !(ANULADAS_EN_CONSULTAS && p.estado_poliza_id === 'A'))
  const estado = s && ESTADOS[estadoSarlaft(s.fecha_diligenciamiento, hoyISO)]
  const avisos = s ? avisosSarlaft(s.datos) : []

  const anular = useMutation({
    mutationFn: anularSarlaft,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: CLAVE_SARLAFT })
      setElegido(null)
      toast.success('Formulario anulado.')
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo anular')),
  })

  return (
    <div className="flex h-full flex-col">
      <EncabezadoPagina titulo={s?.nombre ?? 'SARLAFT'} subtitulo={`${s?.tipo_documento ?? 'Documento'} ${fmtDoc(doc)}`} volver="/sarlaft" />
      <Contenido className="flex max-w-5xl flex-col gap-3">
        {nivel === 'N' ? (
          <MensajeError error="No tiene permiso para ver los formularios SARLAFT." />
        ) : consulta.isError ? (
          <MensajeError error={mensajeAmigable(consulta.error, 'No se pudo cargar')} />
        ) : consulta.isPending ? (
          <Cargando />
        ) : !s || !estado ? (
          <Vacio titulo="No hay formularios vigentes de esta persona." />
        ) : (
          <>
            <Tarjeta className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta>
                <span className="text-[13px]">Llenado el {fmtFecha(aFecha(s.fecha_diligenciamiento))} · {s.aseguradora ?? 'Formato general'}</span>
              </div>
              {ENLACE_PDF && <Enlace key={s.id} s={s} editar={nivel === 'E'} />}
              {validos.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-semibold text-ink-soft">Formularios:</span>
                  {validos.map((x) => (
                    <Chip key={x.id} activo={x.id === s.id} onClick={() => setElegido(x.id)}>{fmtFecha(aFecha(x.fecha_diligenciamiento))}</Chip>
                  ))}
                </div>
              )}
              {avisos.length > 0 && (
                <Aviso>
                  <ul className="list-disc pl-4">{avisos.map((a) => <li key={a}>{a}</li>)}</ul>
                </Aviso>
              )}
            </Tarjeta>

            <Tarjeta className="flex flex-col gap-2 p-4">
              <h2 className="text-[14px] font-bold">Pólizas vigentes de esta persona</h2>
              {clientes.data && !cliente ? (
                <p className="text-[13px] text-ink-soft">No hay un cliente con este documento en el sistema.</p>
              ) : !cliente || polizas.isPending ? (
                <Cargando className="py-4" />
              ) : (
                <>
                  {vigentes.length === 0 && <p className="text-[13px] text-ink-soft">No tiene pólizas vigentes.</p>}
                  <ul className="flex flex-col gap-1">
                    {vigentes.map((p) => (
                      <li key={p.id}>
                        <Link to={`/polizas/${p.id}`} className="flex flex-wrap items-center gap-3 rounded-lg px-2 py-1 text-[13px] hover:bg-muted">
                          <span className="font-semibold">{p.nombre_ramo}</span>
                          <span className="text-ink-soft">{p.nombre_aseg}</span>
                          <span className="min-w-0 flex-1 truncate">{p.bien_asegurado}</span>
                          <span className="num text-ink-soft">vence {fmtFecha(aFecha(p.ffin_poliza))}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link to={`/catalogos/clientes/${cliente.id}/polizas`} className="text-[13px] font-semibold text-navy underline">Ver todas sus pólizas</Link>
                </>
              )}
            </Tarjeta>

            {seccionesDe(s.datos).map((sec) => {
              const con = sec.campos.filter((c) => s.datos[c.c] != null && s.datos[c.c] !== '')
              const tablas = (sec.tablas ?? []).filter((t) => filasDe(s.datos, t.c).length)
              if (!con.length && !tablas.length) return null
              return (
                <Tarjeta key={sec.titulo} className="flex flex-col gap-2 p-4">
                  <h2 className="text-[14px] font-bold">{sec.titulo}</h2>
                  <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-3">
                    {con.map((c) => (
                      <div key={c.c} className="min-w-0">
                        <dt className="text-[12px] font-semibold text-ink-soft">{c.e}</dt>
                        <dd className="break-words">{mostrar(c, s.datos[c.c] as ValorDato)}</dd>
                      </div>
                    ))}
                  </dl>
                  {tablas.map((t) => (
                    <div key={t.c} className="flex flex-col gap-2">
                      <h3 className="text-[13px] font-semibold">{t.e}</h3>
                      {filasDe(s.datos, t.c).map((f, i) => (
                        <dl key={i} className="grid gap-x-4 gap-y-2 rounded-lg border border-line-strong p-3 sm:grid-cols-3">
                          {t.columnas.filter((c) => f[c.c]).map((c) => (
                            <div key={c.c} className="min-w-0">
                              <dt className="text-[12px] font-semibold text-ink-soft">{c.e}</dt>
                              <dd className="break-words">{f[c.c]}</dd>
                            </div>
                          ))}
                        </dl>
                      ))}
                    </div>
                  ))}
                </Tarjeta>
              )
            })}

            {SARLAFT_EDITABLE && (!esJuridica(s.datos) || SARLAFT_JURIDICA) && (
              <div className="flex justify-end">
                <Boton variante="secundario" cargando={generando} onClick={generarPdf}>
                  <FileDown /> Generar PDF para enviar
                </Boton>
              </div>
            )}

            {nivel === 'E' && (
              <div className="flex justify-end gap-2">
                {SARLAFT_EDITABLE && <Boton variante="secundario" onClick={() => setEditando(true)}>Editar este formulario</Boton>}
                <Boton
                  variante="fantasma"
                  cargando={anular.isPending}
                  onClick={async () => {
                    if (await confirmar({ titulo: '¿Anular este formulario?', mensaje: 'Deja de contar. Úselo si quedó mal leído, y cárguelo de nuevo.', confirmar: 'Anular', peligro: true })) anular.mutate(s.id)
                  }}
                >
                  Anular este formulario
                </Boton>
              </div>
            )}
          </>
        )}
      </Contenido>
      {editando && s && (
        <RevisarSarlaft
          key={s.id}
          edicionId={s.id}
          lectura={{ ...s.datos, fecha_diligenciamiento: s.fecha_diligenciamiento, aseguradora: s.aseguradora ?? '', tipo_documento: s.tipo_documento ?? s.datos.tipo_documento }}
          onCerrar={() => setEditando(false)}
        />
      )}
    </div>
  )
}
