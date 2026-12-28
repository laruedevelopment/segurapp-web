import { useEffect, useMemo, useState } from 'react'
import { ANEXOS_EN_UN_CUADRO, ANULADAS_EN_CONSULTAS, RECORDATORIOS_EN_BUSQUEDA, RTM_EN_BUSQUEDA, RUNT_EN_BUSQUEDA, SOAT_SIN_REPETIR } from '@/lib/novedades'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Copy, MessageCircle, Phone, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Aviso, Cargando, Tarjeta } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Input } from '@/components/ui/campos'
import { useCatalogo } from '@/datos/catalogos'
import { buscarRapido, type PolizaRapida } from '@/datos/busquedaRapida'
import { useRunt, type VehiculoRunt } from '@/datos/runt'
import { aseguradoraDelRunt, enlaceTel, esIndefinida, fechasPorRecordar, juntarAnexos, lineasDe, mensajeEmergencia, separarVigentes, soatDeFicha, textoDeBusqueda } from '@/datos/busquedaRapidaLogica'
import { celularWhatsapp } from '@/datos/mensajeLogica'
import { esRecordatorioVacio, esRegistroSoat } from '@/datos/soatRtmLogica'
import { mensajeAmigable } from '@/lib/errores'
import { aFecha, aISO, fmtFecha, hoy } from '@/lib/fechas'
import { extraerPlaca } from '@/lib/placa'
import type { Aseguradora } from '@/lib/tipos'
import { esAdmin, useSesion } from '@/lib/sesion'
import BotonRunt from './polizas/BotonRunt'
import { ASISTENCIA } from '@/lib/novedades'

const PALABRA = ASISTENCIA ? 'asistencia' : 'emergencia'

async function copiar(texto: string, que: string) {
  try {
    await navigator.clipboard.writeText(texto)
    toast.success(`${que} copiado.`)
  } catch {
    toast.error('No se pudo copiar solo. Seleccione el texto y use Ctrl+C.')
  }
}

/**
 * Los números de emergencia y cómo enviárselos al cliente. En el celular cada número ocupa su
 * renglón y los botones son altos (44 px) para tocarlos con el dedo.
 */
function Lineas({ lineas, soat, mensaje, wa, deSoat = false }: { lineas: string[]; soat: boolean; mensaje: string | null; wa: string | null; deSoat?: boolean }) {
  if (!lineas.length) {
    return (
      <p className="text-[13px] text-ink-soft">
        Esta aseguradora no tiene línea de {deSoat ? `SOAT ni de ${PALABRA}` : PALABRA} cargada. Se agrega en <Link to="/catalogos/aseguradoras" className="font-semibold text-navy underline">Catálogos › Aseguradoras</Link>.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      {soat && <span className="text-[13px] font-semibold text-ink-soft">Línea del SOAT:</span>}
      {lineas.map((n) => (
        <span key={n} className="flex items-stretch">
          <a href={enlaceTel(n)} aria-label={`Llamar al ${n}`} className="num inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-l-[10px] border border-line-strong bg-surface px-3 text-[17px] font-bold hover:bg-muted sm:min-h-9 sm:text-[15px]">
            <Phone className="size-4 shrink-0 text-green" /> {n}
          </a>
          <button type="button" aria-label={`Copiar ${n}`} title="Copiar el número" onClick={() => void copiar(n, 'Número')} className="-ml-px inline-flex w-12 items-center justify-center rounded-r-[10px] border border-line-strong bg-surface hover:bg-muted sm:w-9">
            <Copy className="size-4" />
          </button>
        </span>
      ))}
      {mensaje && (
        <div className="grid auto-cols-fr grid-flow-col gap-2 sm:flex">
          {wa && (
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-green px-3 text-[13px] font-semibold text-white hover:opacity-90 sm:min-h-9">
              <MessageCircle className="size-4 shrink-0" /> <span><span className="max-sm:hidden">Enviar por </span>WhatsApp</span>
            </a>
          )}
          <button type="button" onClick={() => void copiar(mensaje, 'Mensaje')} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-[13px] font-semibold text-navy hover:bg-muted sm:min-h-9">
            <Copy className="size-4 shrink-0 max-sm:hidden" /> Copiar mensaje
          </button>
        </div>
      )}
    </div>
  )
}

function Rtm({ vence }: { vence: string | null }) {
  if (!RTM_EN_BUSQUEDA || !vence) return null
  const vencida = vence < aISO(hoy())!
  return (
    <p className={vencida ? 'text-[13px] font-semibold text-danger' : 'text-[13px] text-ink-soft'}>
      Revisión técnico-mecánica: {vencida ? 'venció' : 'vence'} el {fmtFecha(aFecha(vence))}
    </p>
  )
}

/** El SOAT de una placa según el RUNT (la consulta ya guardada), aunque no esté registrado como póliza. */
function SoatDelRunt({ placa, ficha: f, catalogo, cargando, wa, conBoton }: { conBoton: boolean; placa: string; ficha: VehiculoRunt | undefined; catalogo: Aseguradora[]; cargando: boolean; wa: string | null }) {
  const s = f?.encontrado ? soatDeFicha(f) : null
  if (!f || !s) {
    if (cargando) return null
    return (
      <>
        <p className="text-[13px] text-ink-soft">No hay un SOAT guardado del RUNT para {placa}{f && !f.encontrado ? ' (el RUNT no encontró el vehículo)' : ''}.{conBoton ? '' : ' Se consulta desde SOAT/RTM.'}</p>
        <Rtm vence={f?.rtm_vence ?? null} />
      </>
    )
  }
  const aseg = aseguradoraDelRunt(s.aseguradora, catalogo)
  const { numeros, soat } = lineasDe(aseg, true)
  const nombre = aseg?.nombre_aseg ?? s.aseguradora
  const vencido = !!s.vence && s.vence < aISO(hoy())!
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-navy-soft/40 p-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-[12px] font-bold tracking-wide text-ink-soft uppercase">SOAT según el RUNT · {placa}</span>
        <span className="font-bold">{s.aseguradora}</span>
        {s.numero && <span className="num text-[13px] text-ink-soft">N.º {s.numero}</span>}
        {s.vence && <span className={vencido ? 'text-[13px] font-semibold text-danger' : 'text-[13px] text-ink-soft'}>{vencido ? 'venció' : 'vence'} el {fmtFecha(aFecha(s.vence))}</span>}
        <span className="text-[12px] text-ink-soft sm:ml-auto">Consultado el {fmtFecha(aFecha(f.consultado_en.slice(0, 10)))}</span>
      </div>
      <Rtm vence={f.rtm_vence} />
      {aseg ? (
        <Lineas lineas={numeros} soat={soat} deSoat wa={wa} mensaje={mensajeEmergencia(nombre, numeros, placa, soat)} />
      ) : (
        <p className="text-[13px] text-ink-soft">
          No encontré “{s.aseguradora}” en su catálogo de aseguradoras. Agréguela en <Link to="/catalogos/aseguradoras" className="font-semibold text-navy underline">Catálogos › Aseguradoras</Link> con su línea de SOAT.
        </p>
      )}
    </div>
  )
}

function Recordar({ filas }: { filas: PolizaRapida[] }) {
  return fechasPorRecordar(filas).map((r) => (
    <Link key={r.id} to={`/polizas/${r.id}`} className="py-1 text-[13px] text-ink-soft underline-offset-2 hover:underline">
      <span className="font-semibold text-navy">Recordar {r.que}</span>
      {r.bien && ` · ${r.bien}`} · {fmtFecha(aFecha(r.vence))}
      {r.veces > 1 && ` (registrado ${r.veces} veces)`}
    </Link>
  ))
}

function Poliza({ p, aseg: delCatalogo, ficha, catalogo, anexos = [] }: { anexos?: PolizaRapida[]; p: PolizaRapida; aseg: Aseguradora | undefined; ficha: VehiculoRunt | undefined; catalogo: Aseguradora[] }) {
  // Un SOAT registrado sin aseguradora ("INDEFINIDA") toma la que dice el RUNT para esa placa.
  const esSoat = esRegistroSoat(p.nombre_ramo, p.nombre_prod)
  const delRunt = esSoat && esIndefinida(p.nombre_aseg) ? soatDeFicha(ficha) : null
  const encontrada = delRunt ? aseguradoraDelRunt(delRunt.aseguradora, catalogo) : null
  const aseg = encontrada ?? delCatalogo
  const { numeros: lineas, soat } = lineasDe(aseg, esSoat)
  const nombreAseg = (encontrada ? encontrada.nombre_aseg : esIndefinida(p.nombre_aseg) && delRunt ? delRunt.aseguradora : p.nombre_aseg) ?? aseg?.nombre_aseg ?? 'la aseguradora'
  const placa = extraerPlaca(p.bien_asegurado)
  const mensaje = mensajeEmergencia(nombreAseg, lineas, placa, soat)
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-[16px] font-bold sm:text-[14px]">{nombreAseg}</span>
        {delRunt && <span className="text-[12px] text-ink-soft">(según el RUNT)</span>}
        <span className="text-[13px]">{p.nombre_ramo}</span>
        {ANULADAS_EN_CONSULTAS && p.estado_poliza_id === 'A' && <span className="text-[13px] font-semibold text-danger">Anulada</span>}
        {p.bien_asegurado && <span className="w-full min-w-0 break-words text-[13px] text-ink-soft sm:w-auto sm:truncate">{p.bien_asegurado}</span>}
        <Link to={`/polizas/${p.id}`} className="w-full py-1 text-[13px] font-semibold text-navy underline sm:ml-auto sm:w-auto sm:py-0">
          Póliza {p.nro_poliza} · vence {fmtFecha(aFecha(p.ffin_poliza))}
        </Link>
      </div>
      {anexos.length > 0 && (
        <p className="text-[13px] text-ink-soft">
          {anexos.length === 1 ? 'Anexo:' : 'Anexos:'}
          {anexos.map((a) => <Link key={a.id} to={`/polizas/${a.id}`} className="ml-2 inline-block py-1 font-semibold text-navy underline">{a.nro_poliza}</Link>)}
        </p>
      )}
      <Lineas lineas={lineas} soat={soat} deSoat={esSoat} mensaje={mensaje} wa={celularWhatsapp(p.tel_cliente)} />
    </div>
  )
}

/** Primera sección del Inicio: escribir una placa, un documento o un nombre y ver sus pólizas con la línea de emergencia. */
export default function BusquedaRapida() {
  const [texto, setTexto] = useState('')
  const [buscado, setBuscado] = useState('')
  const [verVencidas, setVerVencidas] = useState(false)
  const aseguradoras = useCatalogo('aseguradoras')
  const sesion = useSesion()
  // Consultar gasta cupo: solo el administrador, igual que en SOAT/RTM.
  const conRunt = RUNT_EN_BUSQUEDA && esAdmin(sesion?.usuario)

  useEffect(() => {
    const t = setTimeout(() => setBuscado(textoDeBusqueda(texto) ?? ''), 350)
    return () => clearTimeout(t)
  }, [texto])

  const consulta = useQuery({ queryKey: ['busqueda-rapida', buscado], queryFn: ({ signal }) => buscarRapido(buscado, signal), enabled: !!buscado, staleTime: 30_000 })
  const placaBuscada = useMemo(() => {
    const alfa = buscado.replace(/[^0-9A-Za-z]/g, '').toUpperCase()
    return extraerPlaca(buscado) === alfa ? alfa : null
  }, [buscado])
  // Fichas del RUNT ya guardadas de las placas que se ven (la buscada y las de los SOAT encontrados).
  const placas = useMemo(() => {
    const s = new Set<string>(placaBuscada ? [placaBuscada] : [])
    for (const p of consulta.data ?? []) {
      const pl = conRunt || esRegistroSoat(p.nombre_ramo, p.nombre_prod) ? extraerPlaca(p.bien_asegurado) : null
      if (pl) s.add(pl)
    }
    return [...s].slice(0, 30)
  }, [placaBuscada, consulta.data, conRunt])
  const runt = useRunt(placas)
  const fichas = useMemo(() => new Map((runt.data ?? []).map((f) => [f.placa, f])), [runt.data])
  const porId = useMemo(() => new Map((aseguradoras.data ?? []).map((a) => [a.id, a])), [aseguradoras.data])

  const grupos = useMemo(() => {
    if (!consulta.data) return null
    const hoyISO = aISO(hoy())!
    const anulada = (p: PolizaRapida) => ANULADAS_EN_CONSULTAS && p.estado_poliza_id === 'A'
    const separadas = separarVigentes(consulta.data.filter((p) => !anulada(p)), hoyISO)
    const vigentes = separadas.vigentes
    // Las anuladas solo se ven al pedir las vencidas, y marcadas.
    const vencidas = [...separadas.vencidas, ...consulta.data.filter(anulada)]
    const filas = verVencidas ? [...vigentes, ...vencidas] : vigentes
    const porCliente = new Map<number | string, { nombre: string; cliente: PolizaRapida; polizas: PolizaRapida[] }>()
    for (const p of filas) {
      const k = p.cliente_id ?? `p${p.id}`
      const g = porCliente.get(k) ?? { nombre: p.nombre_cliente ?? 'Sin cliente', cliente: p, polizas: [] }
      g.polizas.push(p)
      porCliente.set(k, g)
    }
    return { lista: [...porCliente.values()], vencidas: vencidas.length, vigentes: vigentes.length }
  }, [consulta.data, verVencidas])

  // Un recordatorio sin aseguradora no tiene a quién llamar: basta una línea. Si es de SOAT y el
  // RUNT dice con quién está, se deja la tarjeta con su línea de asistencia.
  // Si la placa buscada ya muestra arriba su SOAT del RUNT, ahí están los números: tampoco hace falta.
  const soloFecha = (p: PolizaRapida) => {
    if (!RECORDATORIOS_EN_BUSQUEDA || !esRecordatorioVacio(p) || !esIndefinida(p.nombre_aseg)) return false
    const placa = extraerPlaca(p.bien_asegurado) ?? ''
    if (!esRegistroSoat(p.nombre_ramo, p.nombre_prod) || !soatDeFicha(fichas.get(placa))) return true
    return SOAT_SIN_REPETIR && placa === placaBuscada
  }
  // El WhatsApp de la tarjeta del RUNT, solo si no hay duda de a qué cliente escribirle.
  const clientes = SOAT_SIN_REPETIR && grupos ? grupos.lista.map((g) => g.cliente) : (consulta.data ?? [])
  const waRunt = new Set(clientes.map((c) => c.cliente_id)).size === 1 ? celularWhatsapp(clientes[0].tel_cliente) : null

  // Vehículos de los resultados a los que les falta la fecha del SOAT o de la RTM. La consulta se
  // hace con el documento del cliente de su póliza más reciente que no esté anulada.
  const porConsultar = new Map<string, number>()
  if (conRunt && runt.data) {
    for (const p of consulta.data ?? []) {
      const pl = extraerPlaca(p.bien_asegurado)
      if (!pl || p.estado_poliza_id === 'A' || porConsultar.has(pl) || (placaBuscada && pl !== placaBuscada)) continue
      const f = fichas.get(pl)
      if (!f?.soat_vence || !f.rtm_vence) porConsultar.set(pl, p.id)
    }
  }

  const tarjetas = (filas: PolizaRapida[]) => (ANEXOS_EN_UN_CUADRO ? juntarAnexos(filas) : filas.map((p) => ({ poliza: p, anexos: [] as PolizaRapida[] })))

  return (
    <section aria-label="Búsqueda rápida" className="mb-6 flex flex-col gap-3">
      <h2 className="text-[12px] font-bold tracking-wide text-ink-soft uppercase">Búsqueda rápida</h2>
      <Tarjeta className="flex flex-col gap-3 p-3 sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" />
          <Input
            type="search"
            className="h-12 pl-10 text-[16px]"
            placeholder="Placa, cédula, NIT o nombre"
            enterKeyHint="search"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Buscar por placa, documento o nombre"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              setBuscado(textoDeBusqueda(texto) ?? '')
              // En el celular, "Buscar" del teclado lo esconde para ver los resultados.
              if (window.matchMedia('(pointer: coarse)').matches) e.currentTarget.blur()
            }}
          />
        </div>
        {texto.trim() && !textoDeBusqueda(texto) && <p className="text-[13px] text-ink-soft">Escriba al menos 3 caracteres.</p>}
        {buscado && consulta.isPending && <Cargando className="py-4" />}
        {consulta.isError && <Aviso>{mensajeAmigable(consulta.error, 'No se pudo buscar')}</Aviso>}
        {buscado && consulta.data && (
          <>
            {placaBuscada && <SoatDelRunt placa={placaBuscada} ficha={fichas.get(placaBuscada)} catalogo={aseguradoras.data ?? []} cargando={runt.isPending} wa={waRunt} conBoton={porConsultar.size > 0} />}
            {[...porConsultar].slice(0, 5).map(([pl, id]) => (
              <div key={pl} className="-mt-2">
                <span className="text-[13px] text-ink-soft">{pl}: falta la fecha del SOAT o de la revisión técnico-mecánica.</span>
                <BotonRunt polizaId={id} placa={pl} ficha={fichas.get(pl)} />
              </div>
            ))}
            {consulta.data.length === 0 && <p className="text-[14px] text-ink-soft">No se encontró nada con “{buscado}”.</p>}
            {grupos && (
              <>
                {grupos.vigentes === 0 && !verVencidas && <p className="text-[14px] text-ink-soft">No hay pólizas vigentes con esa búsqueda.</p>}
                {grupos.lista.map((g) => {
                  const wa = celularWhatsapp(g.cliente.tel_cliente)
                  return (
                    <div key={g.cliente.cliente_id ?? g.cliente.id} className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-semibold">{g.nombre}</span>
                        {g.cliente.doc_cliente && <span className="num text-[13px] text-ink-soft">{g.cliente.tipodoc_cliente} {g.cliente.doc_cliente}</span>}
                        {g.cliente.tel_cliente && <span className="num text-[13px] text-ink-soft">{g.cliente.tel_cliente}</span>}
                        {wa && (
                          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" title="Escribir por WhatsApp" aria-label="Escribir por WhatsApp" className="inline-flex size-11 items-center justify-center rounded-[10px] border border-line-strong text-green hover:bg-muted sm:size-8">
                            <MessageCircle className="size-4" />
                          </a>
                        )}
                      </div>
                      {tarjetas(g.polizas.filter((p) => !soloFecha(p))).map(({ poliza: p, anexos }) => <Poliza key={p.id} p={p} anexos={anexos} aseg={p.aseg_id != null ? porId.get(p.aseg_id) : undefined} ficha={fichas.get(extraerPlaca(p.bien_asegurado) ?? '')} catalogo={aseguradoras.data ?? []} />)}
                      <Recordar filas={g.polizas.filter(soloFecha)} />
                    </div>
                  )
                })}
                {grupos.vencidas > 0 && (
                  <Boton tamano="sm" variante="fantasma" className="self-start" onClick={() => setVerVencidas(!verVencidas)}>
                    {verVencidas ? 'Ocultar las vencidas' : `Ver también las ${ANULADAS_EN_CONSULTAS ? 'vencidas y anuladas' : 'vencidas'} (${grupos.vencidas})`}
                  </Boton>
                )}
              </>
            )}
          </>
        )}
      </Tarjeta>
    </section>
  )
}
