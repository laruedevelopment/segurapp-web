import { useEstadoSesion } from '@/lib/estadoSesion'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, CopyCheck, FileSpreadsheet, FilterX, MessageCircle, Phone, Plus, RefreshCw, X } from 'lucide-react'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Cargando, Chip, Etiqueta, MensajeError, Tarjeta, Vacio } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Input } from '@/components/ui/campos'
import { CLAVE_SOAT, listarSoatVehiculos } from '@/datos/soat'
import { DIAS_SOAT_POR_VENCER, esTodoRiesgo, filtrarVehiculos, type EstadoSoat, type FilaSoat } from '@/datos/soatLogica'
import { primerTelefono, telefonoWhatsapp, textoDias } from '@/datos/vencimientosLogica'
import { textoRtm } from '@/datos/soatRtmLogica'
import { causaAmigable } from '@/lib/errores'
import { useConsultasRuntMes, useRunt, type VehiculoRunt } from '@/datos/runt'
import { esAdmin, useSesion } from '@/lib/sesion'
import { DESCARTAR_TODOS, EN_REVISION, EXCEL_SOAT, NOVEDADES, RESULTADO_RUNT, SOAT_REPETIDOS, SOAT_RTM, SOAT_TODAS, TEXTOS_SEGUIMIENTO, VISTA_AMPLIA } from '@/lib/novedades'
import { CasillaTactil } from '@/components/ui/campos'
import { toast } from 'sonner'
import { aLineaSoat } from './soatLineas'
import MensajeCliente from '@/components/MensajeCliente'
import { mensajeSoat } from '@/datos/mensajeLogica'
import { useGestionRunt } from '@/datos/runtGestion'
import { gestionDeFilas, noEncontrados, separarDescartados, type GestionRunt as Gestion } from '@/datos/runtGestionLogica'
import GestionRunt from './GestionRunt'
import ResultadoRunt from './ResultadoRunt'
import { Fragment } from 'react'
import BotonRunt from './BotonRunt'
import TandaRunt from './TandaRunt'
import { pendientesDeRunt } from './runtTandaLogica'
import { aFecha, fmtFecha } from '@/lib/fechas'
import { cn } from '@/lib/utils'

const ESTADOS: { e: EstadoSoat; etiqueta: string; clase: string; borde: string }[] = [
  { e: 'sin', etiqueta: 'sin SOAT registrado', clase: 'bg-danger text-white', borde: 'border-l-danger' },
  { e: 'vencido', etiqueta: 'vencidos', clase: 'bg-danger-soft text-danger', borde: 'border-l-danger' },
  { e: 'porVencer', etiqueta: 'por vencer (45 días o menos)', clase: 'bg-warning-soft text-warning-ink', borde: 'border-l-warning' },
  { e: 'vigente', etiqueta: 'vigentes', clase: 'bg-green-soft text-green-ink', borde: 'border-l-green' },
]

function urlNuevoSoat(f: FilaSoat) {
  const p = new URLSearchParams({ soat: String(f.vehiculo.id), placa: f.placa })
  if (f.finSugerido) p.set('soatFin', f.finSugerido)
  return `/polizas/nueva?${p.toString()}`
}

function Fila({ f, ficha, conRunt, puedeDecidir, gestion, marcada, onMarcar }: { f: FilaSoat; ficha: VehiculoRunt | undefined; conRunt: boolean; puedeDecidir: boolean; gestion: Gestion | undefined; marcada?: boolean; onMarcar?: () => void }) {
  const descartado = !!gestion?.descartado
  const conGestion = puedeDecidir && (DESCARTAR_TODOS || descartado || !!gestion?.documento || ficha?.encontrado === false || f.estado === 'sin' || f.estado === 'vencido')
  const meta = ESTADOS.find((x) => x.e === f.estadoProximo)!
  const v = f.vehiculo
  const tel = primerTelefono(v.tel)
  const wa = telefonoWhatsapp(tel)
  const estadoSoatFila = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="num rounded-md bg-[#f6d33a] px-2 py-0.5 text-[15px] font-bold tracking-wider text-black">{f.placa}</span>
      <Etiqueta tono={f.estado === 'vigente' ? 'verde' : f.estado === 'porVencer' ? 'alerta' : 'peligro'}>
        {f.estado === 'sin' ? 'Sin SOAT registrado' : `SOAT: ${textoDias(f.dias ?? 0)}`}
      </Etiqueta>
      {f.vehiculo.soloSoat && <Etiqueta tono="navy">Solo SOAT</Etiqueta>}
      {f.soatVence && <span className="text-[13px] text-ink-soft">{fmtFecha(aFecha(f.soatVence))}</span>}
      {SOAT_RTM && (
        <div className="flex w-full flex-wrap items-center gap-2">
          {f.rtmVence ? (
            <>
              <Etiqueta tono={f.rtmDias! < 0 ? 'peligro' : f.rtmDias! <= DIAS_SOAT_POR_VENCER ? 'alerta' : 'verde'}>{textoRtm(f.rtmDias!)}</Etiqueta>
              <span className="text-[13px] text-ink-soft">{fmtFecha(aFecha(f.rtmVence))}</span>
            </>
          ) : (
            <span className="text-[12px] text-ink-soft">RTM: sin dato</span>
          )}
          {f.proximo && f.rtmVence && f.soatVence && <span className="w-full text-[12px] font-semibold">Próximo a vencer: {f.proximo.que}</span>}
        </div>
      )}
    </div>
  )
  const enlace = (
    <Link to={`/polizas/${v.id}`} className="font-semibold text-navy underline-offset-2 hover:underline">
      Póliza #{v.id}
    </Link>
  )
  const seguro = `${[v.nombreAseg, v.ramo, v.producto].filter(Boolean).join(' · ')} · vence ${fmtFecha(aFecha(v.vence))}`
  const contacto = (
    <>
    {tel ? (
      <a href={`tel:${tel.replace(/[^\d+]/g, '')}`} title={`Llamar a ${tel}`} className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:bg-muted">
        <Phone className="size-4" /> {tel}
      </a>
    ) : (
      <span className="inline-flex h-9 items-center px-2 text-[12px] text-ink-soft">Sin teléfono</span>
    )}
    {EN_REVISION && (
      <MensajeCliente
        cliente={v.nombreCliente}
        telefono={v.tel}
        redactar={(r, ahora, t) => mensajeSoat({ cliente: v.nombreCliente, placa: f.placa, vence: f.soatVence, dias: f.dias, rtmVence: f.rtmVence, rtmDias: f.rtmDias }, r, ahora, t)}
      />
    )}
    {!EN_REVISION && wa && (
      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" title="Escribir por WhatsApp" aria-label="Escribir por WhatsApp" className="inline-flex size-9 items-center justify-center rounded-[10px] border border-line-strong text-green hover:bg-muted">
        <MessageCircle className="size-4" />
      </a>
    )}
    </>
  )
  const registrar = (
    <>
      {f.estado !== 'vigente' && !descartado && (
        <Link
          to={urlNuevoSoat(f)}
          className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-navy px-3 text-[13px] font-semibold text-white hover:bg-navy-dark [&_svg]:size-3.5"
        >
          <Plus /> Registrar SOAT
        </Link>
      )}
    </>
  )
  const runt = conRunt && !descartado && <BotonRunt polizaId={v.id} placa={f.placa} ficha={ficha} />
  const decidir = conGestion && <GestionRunt f={f} ficha={ficha} gestion={gestion} puedeConsultar={conRunt} />
  // Cuando lo único que hay que decidir es si se descarta, va en el mismo renglón del RUNT.
  const enUnRenglon = VISTA_AMPLIA && !descartado && !gestion?.documento && ficha?.encontrado !== false

  return (
    <Tarjeta className={cn('border-l-4 p-4', meta.borde, VISTA_AMPLIA && '@container', marcada && 'ring-2 ring-navy/40')}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        {onMarcar && <CasillaTactil className="-mt-2 -mr-2 -ml-2" checked={!!marcada} onChange={onMarcar} label={`Seleccionar el vehículo ${f.placa}`} />}
        {VISTA_AMPLIA ? (
          // Con espacio, cada dato tiene su columna; en pantallas angostas se apilan.
          <div className="grid min-w-0 flex-1 gap-x-5 gap-y-1.5 @4xl:grid-cols-[19rem_minmax(0,1fr)_minmax(0,1.2fr)]">
            <div>{estadoSoatFila}</div>
            <div className="min-w-0">
              <div className="font-semibold">{v.nombreCliente ?? '—'}</div>
              {v.asesor && <div className="text-[12px] text-ink-soft">Asesor: {v.asesor}</div>}
            </div>
            <div className="min-w-0 text-[13px] text-ink-soft">
              {enlace} · {seguro}
            </div>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            {estadoSoatFila}
            <div className="mt-1 font-semibold">{v.nombreCliente ?? '—'}</div>
            <div className="text-[13px] text-ink-soft">
              {enlace}
              {' · '}
              {seguro}
            </div>
            {v.asesor && <div className="text-[12px] text-ink-soft">Asesor: {v.asesor}</div>}
          </div>
        )}
        <div className={cn('flex flex-col items-end gap-2', VISTA_AMPLIA && '@7xl:w-[29rem] @7xl:flex-row @7xl:items-center @7xl:justify-end')}>
          <div className="flex gap-1.5">{contacto}</div>
          {registrar}
        </div>
      </div>
      {enUnRenglon ? (
        <div className="mt-2 flex flex-wrap items-start border-t border-line pt-2 [&>*>div]:mt-0 [&>*>div]:border-t-0 [&>*>div]:pt-0">
          {!TEXTOS_SEGUIMIENTO && decidir && <div className="pr-4">{decidir}</div>}
          <div className="min-w-0 flex-1">{runt}</div>
          {/* A la derecha, junto al botón de consultar el RUNT y los demás botones del SOAT. */}
          {TEXTOS_SEGUIMIENTO && decidir && <div className="pl-2">{decidir}</div>}
        </div>
      ) : (
        <>
          {runt}
          {decidir}
        </>
      )}
    </Tarjeta>
  )
}

/** Sin la ventana de resultado: la ficha se abre en la misma tarjeta. */
function SinVentana({ children }: Parameters<typeof ResultadoRunt>[0]) {
  return <Fragment>{children}</Fragment>
}

/** Vehículos asegurados con nosotros y el estado de su SOAT: quién no tiene, a quién se le venció o vence pronto. */
export default function SoatVehiculos() {
  const consulta = useQuery({ queryKey: CLAVE_SOAT, queryFn: listarSoatVehiculos, refetchOnMount: 'always' })
  const [estado, setEstado] = useEstadoSesion<EstadoSoat | null>('soat.estado', 'sin')
  const [soloTodoRiesgo, setSoloTodoRiesgo] = useEstadoSesion('soat.todoRiesgo', false)
  const [q, setQ] = useEstadoSesion('soat.q', '')
  const todas = consulta.data
  const sesion = useSesion()
  const conRunt = NOVEDADES && esAdmin(sesion?.usuario)
  // Descartar y ver las listas aparte puede cualquier usuario; consultar el RUNT, solo el administrador.
  const conGestion = EN_REVISION && (DESCARTAR_TODOS ? !!sesion : conRunt)
  const placas = conRunt || conGestion ? (todas ?? []).map((f) => f.placa) : []
  const fichas = useRunt(placas)
  const porPlaca = useMemo(() => new Map((fichas.data ?? []).map((r) => [r.placa, r])), [fichas.data])
  const gestiones = useGestionRunt(conGestion ? placas : [])
  const { activas, descartadas } = useMemo(() => separarDescartados(todas ?? [], gestiones.data ?? []), [todas, gestiones.data])
  const gestionDe = useMemo(() => gestionDeFilas(gestiones.data ?? []), [gestiones.data])
  /** Listas aparte de los estados: los que el RUNT no encontró y los descartados. */
  const [vistaGuardada, setVista] = useEstadoSesion<'noEncontrados' | 'descartados' | null>('soat.vista', null)
  const vista = conGestion ? vistaGuardada : null
  const base = useMemo(() => filtrarVehiculos(activas, q, soloTodoRiesgo), [activas, soloTodoRiesgo, q])
  const sinHallar = noEncontrados(base, porPlaca)
  const fuera = filtrarVehiculos(descartadas, q, false)
  const hayTodoRiesgo = (todas ?? []).some((f) => esTodoRiesgo(f.vehiculo))
  const filtrada = !!q.trim() || (soloTodoRiesgo && hayTodoRiesgo)
  const limpiar = () => {
    setQ('')
    setSoloTodoRiesgo(false)
    setEstado(null)
    setVista(null)
  }
  const filas = vista === 'noEncontrados' ? sinHallar : vista === 'descartados' ? fuera : base.filter((f) => !estado || f.estadoProximo === estado)
  // En revisión: la tanda no repite los no encontrados (con el mismo documento saldrían igual).
  const paraTanda = conGestion ? base.filter((f) => porPlaca.get(f.placa)?.encontrado !== false) : base
  const usadas = useConsultasRuntMes(conRunt)
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set())
  const [exportando, setExportando] = useState(false)
  // Solo cuentan las marcadas que se están viendo; sin marcar ninguna, sale toda la lista.
  const seleccion = filas.filter((f) => marcadas.has(f.placa))
  const paraSacar = seleccion.length > 0 ? seleccion : filas
  const todasMarcadas = filas.length > 0 && seleccion.length === filas.length
  const alternar = (placa: string) =>
    setMarcadas((m) => {
      const n = new Set(m)
      if (!n.delete(placa)) n.add(placa)
      return n
    })
  const exportar = async () => {
    setExportando(true)
    try {
      const { descargarSoat } = await import('@/paginas/reportes/excel')
      descargarSoat(paraSacar.map((f) => aLineaSoat(f, porPlaca.get(f.placa))))
      toast.success('Excel generado correctamente.')
    } catch (e) {
      toast.error(`Error al exportar: ${causaAmigable(e, 'No se pudo generar el archivo')}`)
    } finally {
      setExportando(false)
    }
  }
  const cuenta = (e: EstadoSoat) => base.filter((f) => f.estadoProximo === e).length

  const Resultado = RESULTADO_RUNT ? ResultadoRunt : SinVentana

  return (
    <Resultado
      filaDe={(placa) => (todas ?? []).find((f) => f.placa === placa)}
      urlRegistrar={urlNuevoSoat}
      verEnLista={(placa) => {
        setQ(placa)
        setEstado(null)
        setVista(null)
        setSoloTodoRiesgo(false)
      }}
    >
    <div className="flex h-full flex-col">
      <EncabezadoPagina
        titulo={SOAT_RTM ? 'SOAT/RTM' : NOVEDADES ? 'SOAT' : 'SOAT de los vehículos'}
        subtitulo={SOAT_TODAS ? 'Todas las placas aseguradas o con SOAT registrado, y el estado de su SOAT' : 'Vehículos con póliza vigente (livianos y pesados) y el estado de su SOAT'}
        volver="/"
        acciones={
          <>
          {SOAT_REPETIDOS && (
            <Link to="/polizas/soat/repetidos" className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:bg-muted">
              <CopyCheck className="size-4" /> SOAT repetidos
            </Link>
          )}
          <Boton variante="fantasma" tamano="icono" title="Recargar" onClick={() => void consulta.refetch()} disabled={consulta.isFetching}>
            <RefreshCw className={consulta.isFetching ? 'animate-spin' : ''} />
          </Boton>
          </>
        }
      />
      <Contenido className={cn('flex flex-col gap-3', !VISTA_AMPLIA && 'max-w-4xl')}>
        <div className="flex flex-wrap items-center gap-2">
          {ESTADOS.map((x) => (
            <button
              key={x.e}
              type="button"
              aria-pressed={!vista && estado === x.e}
              onClick={() => {
                setEstado(!vista && estado === x.e ? null : x.e)
                setVista(null)
              }}
              className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-all', x.clase, !vista && estado === x.e ? 'ring-2 ring-ink/50' : vista || estado ? 'opacity-50' : '')}
            >
              {cuenta(x.e)} {x.etiqueta}
            </button>
          ))}
          {conGestion && (
            <>
              <Chip activo={vista === 'noEncontrados'} onClick={() => setVista(vista === 'noEncontrados' ? null : 'noEncontrados')}>
                {sinHallar.length} no encontrados en el RUNT
              </Chip>
              {(descartadas.length > 0 || vista === 'descartados') && (
                <Chip activo={vista === 'descartados'} onClick={() => setVista(vista === 'descartados' ? null : 'descartados')}>
                  {fuera.length} descartados
                </Chip>
              )}
            </>
          )}
          {hayTodoRiesgo && <Chip activo={soloTodoRiesgo} onClick={() => setSoloTodoRiesgo((x) => !x)}>Solo todo riesgo</Chip>}
          <div className="relative ml-auto">
            <Input className="h-8 w-56 pr-8" placeholder="Buscar placa o cliente" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && (
              <button type="button" onClick={() => setQ('')} title="Borrar la búsqueda" aria-label="Borrar la búsqueda" className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-1 text-ink-soft hover:bg-muted hover:text-ink">
                <X className="size-3.5" />
              </button>
            )}
          </div>
          {(filtrada || estado !== null || vista !== null) && (
            <Boton variante="secundario" tamano="sm" onClick={limpiar}>
              <FilterX /> Ver todos
            </Boton>
          )}
        </div>
        {/* Fuera de la lista para que la tanda siga a la vista aunque la lista se filtre o se quede vacía. */}
        {conRunt && todas && (todas.length === 0 || fichas.data) && (
          <TandaRunt pendientes={pendientesDeRunt(paraTanda, porPlaca, new Date())} usadas={usadas.data} filtrada={filtrada} />
        )}
        {consulta.isError && !consulta.data ? (
          <MensajeError error={causaAmigable(consulta.error, 'No se pudo cargar el cruce de SOAT')} />
        ) : consulta.isPending ? (
          <Cargando texto="Cruzando placas con los SOAT…" />
        ) : filas.length === 0 ? (
          <Vacio icono={<CheckCircle2 className="text-green" />} titulo="No hay vehículos en esta lista." />
        ) : (
          <>
            {EXCEL_SOAT && (
              <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3 py-1 shadow-sm">
                <CasillaTactil
                  checked={todasMarcadas}
                  indeterminada={seleccion.length > 0 && !todasMarcadas}
                  onChange={() => setMarcadas(todasMarcadas ? new Set() : new Set(filas.map((f) => f.placa)))}
                  label="Seleccionar todos los vehículos de la lista"
                />
                <span className="mr-auto text-[13px] text-ink-soft">
                  {seleccion.length > 0 ? (seleccion.length === 1 ? 'Saldrá el vehículo marcado.' : `Saldrán los ${seleccion.length} marcados.`) : filas.length === 1 ? 'Saldrá el vehículo de la lista.' : `Saldrán los ${filas.length} de la lista. Marque algunos para sacar solo esos.`}
                </span>
                <Boton variante="verde" tamano="sm" onClick={exportar} cargando={exportando}>
                  {!exportando && <FileSpreadsheet />}
                  Exportar a Excel
                </Boton>
              </div>
            )}
            {filas.map((f) => <Fila key={f.placa} f={f} ficha={porPlaca.get(f.placa)} conRunt={conRunt} puedeDecidir={conGestion} gestion={gestionDe(f)} marcada={marcadas.has(f.placa)} onMarcar={EXCEL_SOAT ? () => alternar(f.placa) : undefined} />)}
            <p className="text-[12px] text-ink-soft">
              {filas.length} {filas.length === 1 ? 'vehículo' : 'vehículos'}. El SOAT se busca por la placa entre los SOAT del mismo cliente: si se registró a nombre de otra persona, aparecerá como "sin SOAT".
            </p>
          </>
        )}
      </Contenido>
    </div>
    </Resultado>
  )
}
