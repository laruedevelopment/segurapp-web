import { useEffect, useMemo, useState } from 'react'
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
import { aseguradoraDelRunt, enlaceTel, esIndefinida, lineasDe, mensajeEmergencia, separarVigentes, soatDeFicha, textoDeBusqueda } from '@/datos/busquedaRapidaLogica'
import { celularWhatsapp } from '@/datos/mensajeLogica'
import { esRegistroSoat } from '@/datos/soatRtmLogica'
import { mensajeAmigable } from '@/lib/errores'
import { aFecha, aISO, fmtFecha, hoy } from '@/lib/fechas'
import { extraerPlaca } from '@/lib/placa'
import type { Aseguradora } from '@/lib/tipos'

async function copiar(texto: string, que: string) {
  try {
    await navigator.clipboard.writeText(texto)
    toast.success(`${que} copiado.`)
  } catch {
    toast.error('No se pudo copiar solo. Seleccione el texto y use Ctrl+C.')
  }
}

function Lineas({ lineas, soat, mensaje }: { lineas: string[]; soat: boolean; mensaje: string | null }) {
  if (!lineas.length) {
    return (
      <p className="text-[13px] text-ink-soft">
        Esta aseguradora no tiene línea de {soat ? 'SOAT ni de emergencia' : 'emergencia'} cargada. Se agrega en <Link to="/catalogos/aseguradoras" className="font-semibold text-navy underline">Catálogos › Aseguradoras</Link>.
      </p>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {soat && <span className="text-[13px] font-semibold text-ink-soft">Línea del SOAT:</span>}
      {lineas.map((n) => (
        <span key={n} className="inline-flex items-center gap-1">
          <a href={enlaceTel(n)} className="num inline-flex h-9 items-center gap-1.5 rounded-l-[10px] border border-line-strong px-3 text-[15px] font-bold hover:bg-muted">
            <Phone className="size-4 text-green" /> {n}
          </a>
          <button type="button" aria-label={`Copiar ${n}`} title="Copiar el número" onClick={() => void copiar(n, 'Número')} className="-ml-1 inline-flex size-9 items-center justify-center rounded-r-[10px] border border-line-strong hover:bg-muted">
            <Copy className="size-4" />
          </button>
        </span>
      ))}
      {mensaje && <Boton tamano="sm" variante="fantasma" onClick={() => void copiar(mensaje, 'Mensaje')}>Copiar mensaje</Boton>}
    </div>
  )
}

/** El SOAT de una placa según el RUNT (la consulta ya guardada), aunque no esté registrado como póliza. */
function SoatDelRunt({ placa, ficha: f, catalogo, cargando }: { placa: string; ficha: VehiculoRunt | undefined; catalogo: Aseguradora[]; cargando: boolean }) {
  const s = f?.encontrado ? soatDeFicha(f) : null
  if (!f || !s) {
    if (cargando) return null
    return <p className="text-[13px] text-ink-soft">No hay un SOAT guardado del RUNT para {placa}{f && !f.encontrado ? ' (el RUNT no encontró el vehículo)' : ''}. Se consulta desde SOAT/RTM.</p>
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
        <span className="ml-auto text-[12px] text-ink-soft">Consultado el {fmtFecha(aFecha(f.consultado_en.slice(0, 10)))}</span>
      </div>
      {aseg ? (
        <Lineas lineas={numeros} soat={soat} mensaje={mensajeEmergencia(nombre, numeros, placa, soat)} />
      ) : (
        <p className="text-[13px] text-ink-soft">
          No encontré “{s.aseguradora}” en su catálogo de aseguradoras. Agréguela en <Link to="/catalogos/aseguradoras" className="font-semibold text-navy underline">Catálogos › Aseguradoras</Link> con su línea de SOAT.
        </p>
      )}
    </div>
  )
}

function Poliza({ p, aseg: delCatalogo, ficha, catalogo }: { p: PolizaRapida; aseg: Aseguradora | undefined; ficha: VehiculoRunt | undefined; catalogo: Aseguradora[] }) {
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
        <span className="font-bold">{nombreAseg}</span>
        {delRunt && <span className="text-[12px] text-ink-soft">(según el RUNT)</span>}
        <span className="text-[13px]">{p.nombre_ramo}</span>
        {p.bien_asegurado && <span className="min-w-0 truncate text-[13px] text-ink-soft">{p.bien_asegurado}</span>}
        <Link to={`/polizas/${p.id}`} className="ml-auto text-[13px] font-semibold text-navy underline">
          Póliza {p.nro_poliza} · vence {fmtFecha(aFecha(p.ffin_poliza))}
        </Link>
      </div>
      <Lineas lineas={lineas} soat={soat} mensaje={mensaje} />
    </div>
  )
}

/** Primera sección del Inicio: escribir una placa, un documento o un nombre y ver sus pólizas con la línea de emergencia. */
export default function BusquedaRapida() {
  const [texto, setTexto] = useState('')
  const [buscado, setBuscado] = useState('')
  const [verVencidas, setVerVencidas] = useState(false)
  const aseguradoras = useCatalogo('aseguradoras')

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
      const pl = esRegistroSoat(p.nombre_ramo, p.nombre_prod) ? extraerPlaca(p.bien_asegurado) : null
      if (pl) s.add(pl)
    }
    return [...s].slice(0, 30)
  }, [placaBuscada, consulta.data])
  const runt = useRunt(placas)
  const fichas = useMemo(() => new Map((runt.data ?? []).map((f) => [f.placa, f])), [runt.data])
  const porId = useMemo(() => new Map((aseguradoras.data ?? []).map((a) => [a.id, a])), [aseguradoras.data])

  const grupos = useMemo(() => {
    if (!consulta.data) return null
    const hoyISO = aISO(hoy())!
    const { vigentes, vencidas } = separarVigentes(consulta.data, hoyISO)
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

  return (
    <section aria-label="Búsqueda rápida" className="mb-6 flex flex-col gap-3">
      <h2 className="text-[12px] font-bold tracking-wide text-ink-soft uppercase">Búsqueda rápida</h2>
      <Tarjeta className="flex flex-col gap-3 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" />
          <Input
            type="search"
            className="h-12 pl-10 text-[16px]"
            placeholder="Placa, cédula o NIT, o nombre del cliente"
            aria-label="Buscar por placa, documento o nombre"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') setBuscado(textoDeBusqueda(texto) ?? '') }}
          />
        </div>
        {texto.trim() && !textoDeBusqueda(texto) && <p className="text-[13px] text-ink-soft">Escriba al menos 3 caracteres.</p>}
        {buscado && consulta.isPending && <Cargando className="py-4" />}
        {consulta.isError && <Aviso>{mensajeAmigable(consulta.error, 'No se pudo buscar')}</Aviso>}
        {buscado && consulta.data && (
          <>
            {placaBuscada && <SoatDelRunt placa={placaBuscada} ficha={fichas.get(placaBuscada)} catalogo={aseguradoras.data ?? []} cargando={runt.isPending} />}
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
                          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" title="Escribir por WhatsApp" aria-label="Escribir por WhatsApp" className="inline-flex size-8 items-center justify-center rounded-[10px] border border-line-strong text-green hover:bg-muted">
                            <MessageCircle className="size-4" />
                          </a>
                        )}
                      </div>
                      {g.polizas.map((p) => <Poliza key={p.id} p={p} aseg={p.aseg_id != null ? porId.get(p.aseg_id) : undefined} ficha={fichas.get(extraerPlaca(p.bien_asegurado) ?? '')} catalogo={aseguradoras.data ?? []} />)}
                    </div>
                  )
                })}
                {grupos.vencidas > 0 && (
                  <Boton tamano="sm" variante="fantasma" className="self-start" onClick={() => setVerVencidas(!verVencidas)}>
                    {verVencidas ? 'Ocultar las vencidas' : `Ver también las vencidas (${grupos.vencidas})`}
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
