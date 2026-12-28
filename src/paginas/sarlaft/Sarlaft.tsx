import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ChevronRight, Pencil, ShieldCheck, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Cargando, Chip, Etiqueta, MensajeError, Vacio } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Input } from '@/components/ui/campos'
import { extraerSarlaft } from '@/datos/ia'
import { useNivel } from '@/datos/permisos'
import { CLAVE_SARLAFT, clientesPorDocumento, listarSarlaft } from '@/datos/sarlaft'
import { ESTADOS, estadoSarlaft, porPersona, type EstadoSarlaft } from '@/datos/sarlaftLogica'
import { causaAmigable, mensajeAmigable } from '@/lib/errores'
import { aFecha, aISO, fmtFecha, hoy } from '@/lib/fechas'
import { normalizarAlfanumerico, normalizarTexto } from '@/lib/filtros'
import { fmtDoc } from '@/lib/numeros'
import { SARLAFT_EDITABLE, SARLAFT_JURIDICA } from '@/lib/novedades'
import RevisarSarlaft from './RevisarSarlaft'

/** Los formularios SARLAFT por persona: quién está al día y a quién hay que pedírselo de nuevo. */
export default function Sarlaft() {
  const nivel = useNivel('sarlaft')
  const puedeVer = nivel === 'V' || nivel === 'E'
  const consulta = useQuery({ queryKey: [...CLAVE_SARLAFT, 'lista'], queryFn: listarSarlaft, enabled: puedeVer })
  const personas = useMemo(() => porPersona(consulta.data ?? []), [consulta.data])
  const docs = personas.map((p) => p.doc_norm)
  const clientes = useQuery({ queryKey: [...CLAVE_SARLAFT, 'clientes', docs.join()], queryFn: () => clientesPorDocumento(docs), enabled: docs.length > 0 })
  const conCliente = new Set((clientes.data ?? []).map((c) => c.doc_cliente_norm))
  const [filtro, setFiltro] = useState<EstadoSarlaft | null>(null)
  const [texto, setTexto] = useState('')
  const [lectura, setLectura] = useState<Record<string, unknown> | null>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const hoyISO = aISO(hoy())!

  const leer = useMutation({
    mutationFn: extraerSarlaft,
    onSuccess: (r) => {
      if (!r.es_sarlaft) toast.error('Este documento no parece un formulario SARLAFT.')
      else if (r.persona_juridica && !(SARLAFT_JURIDICA && r.tipo_persona === 'juridica')) toast.error('Es un formulario de empresa. Por ahora solo se leen los de persona natural.')
      else setLectura(r)
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo leer el documento')),
  })

  const q = normalizarTexto(texto)
  const qDoc = normalizarAlfanumerico(texto)
  const estadoDe = (fecha: string) => estadoSarlaft(fecha, hoyISO)
  const filas = personas.filter(
    (p) => (!filtro || estadoDe(p.fecha_diligenciamiento) === filtro) && (!q || normalizarTexto(p.nombre).includes(q) || (!!qDoc && p.doc_norm.includes(qDoc))),
  )

  return (
    <div className="flex h-full flex-col">
      <EncabezadoPagina
        titulo="SARLAFT"
        subtitulo="Formularios de conocimiento del cliente"
        volver="/"
        acciones={
          nivel === 'E' && (
            <>
              <input
                ref={archivo}
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) leer.mutate(f)
                }}
              />
              {SARLAFT_EDITABLE && (
                <Boton variante="secundario" onClick={() => setLectura({ manual: true, fecha_diligenciamiento: aISO(hoy())! })}>
                  <Pencil /> Crear a mano
                </Boton>
              )}
              <Boton cargando={leer.isPending} onClick={() => archivo.current?.click()}>
                <Upload /> Cargar formulario
              </Boton>
            </>
          )
        }
      />
      <Contenido className="flex max-w-5xl flex-col gap-3">
        {leer.isPending && <Cargando texto="Leyendo el formulario… puede tardar un minuto" className="py-4" />}
        {nivel === 'N' ? (
          <MensajeError error="No tiene permiso para ver los formularios SARLAFT. Pídalo al administrador." />
        ) : consulta.isError ? (
          <MensajeError error={mensajeAmigable(consulta.error, 'No se pudieron cargar los formularios')} />
        ) : consulta.isPending ? (
          <Cargando />
        ) : personas.length === 0 ? (
          <Vacio icono={<ShieldCheck />} titulo="Todavía no hay formularios" detalle="Cargue el PDF o la foto de un SARLAFT firmado y la aplicación lee los datos." />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Chip activo={filtro == null} onClick={() => setFiltro(null)}>Todos ({personas.length})</Chip>
              {(Object.keys(ESTADOS) as EstadoSarlaft[]).map((e) => (
                <Chip key={e} activo={filtro === e} onClick={() => setFiltro(e)}>
                  {ESTADOS[e].texto} ({personas.filter((p) => estadoDe(p.fecha_diligenciamiento) === e).length})
                </Chip>
              ))}
              <Input className="ml-auto max-w-xs" placeholder="Buscar por nombre o documento" aria-label="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)} />
            </div>
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
              {filas.map((p) => {
                const estado = ESTADOS[estadoDe(p.fecha_diligenciamiento)]
                return (
                  <li key={p.doc_norm}>
                    <Link to={`/sarlaft/${p.doc_norm}`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-muted">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{p.nombre}</div>
                        <div className="num text-[12.5px] text-ink-soft">
                          {p.tipo_documento} {fmtDoc(p.doc_norm)}
                          {clientes.data && !conCliente.has(p.doc_norm) && ' · sin cliente en el sistema'}
                        </div>
                      </div>
                      <div className="text-right text-[12.5px] text-ink-soft">
                        <div className="num">Llenado {fmtFecha(aFecha(p.fecha_diligenciamiento))}</div>
                        <div>{p.aseguradora ?? 'Formato general'}</div>
                      </div>
                      <Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta>
                      <ChevronRight className="size-4 text-ink-soft" />
                    </Link>
                  </li>
                )
              })}
              {filas.length === 0 && <li className="px-4 py-6 text-center text-ink-soft">Nada con ese filtro.</li>}
            </ul>
          </>
        )}
      </Contenido>
      {lectura && <RevisarSarlaft lectura={lectura} onCerrar={() => setLectura(null)} />}
    </div>
  )
}
