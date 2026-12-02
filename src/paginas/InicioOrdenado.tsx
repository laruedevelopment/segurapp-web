import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, FilePlus2, Phone, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Contenido } from '@/components/layout/AppShell'
import MensajeCliente from '@/components/MensajeCliente'
import { Cargando, Chip, MensajeError } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Input } from '@/components/ui/campos'
import { useCasosPendientes } from '@/datos/casos'
import { useConteoComisionesSospechosas } from '@/datos/comisionesRevision'
import { useConteoEliminaciones } from '@/datos/eliminacion'
import { paraContactar, type VistaContacto } from '@/datos/inicioLogica'
import { admiteMensaje, mensajeSeguro, nombrePropio } from '@/datos/mensajeLogica'
import { filtrarPorRamo, type MarcasRamo } from '@/datos/ramosVencimientosLogica'
import { CLAVE_VENCIMIENTOS, guardarSeguimiento, listarVencimientos, type Vencimiento } from '@/datos/vencimientos'
import { primerTelefono, resumir, textoDias, type EstadoSeguimiento } from '@/datos/vencimientosLogica'
import { causaAmigable } from '@/lib/errores'
import { guardarSesion, leerSesion } from '@/lib/estadoSesion'
import { aFecha, fmtFecha, hoy } from '@/lib/fechas'
import { esAdmin, useSesion, veComisiones } from '@/lib/sesion'
import { ES_PRUEBAS } from '@/lib/supabase'
import { cn } from '@/lib/utils'

const MAXIMO = 8
const enlace = 'font-semibold text-navy underline-offset-2 hover:underline'

/** Una cifra del día; lleva a la lista que la explica. */
function Cifra({ a, n, texto, tono }: { a: string; n: number | undefined; texto: string; tono: string }) {
  return (
    <Link to={a} className="flex flex-col gap-0.5 bg-surface px-5 py-4 transition-colors hover:bg-muted">
      <span className={cn('num text-3xl leading-none font-bold', n ? tono : 'text-ink-soft')}>{n ?? '…'}</span>
      <span className="text-[13px] text-ink-soft">{texto}</span>
    </Link>
  )
}

function Panel({ titulo, children, className }: { titulo: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={titulo} className={cn('overflow-hidden rounded-xl border border-line bg-surface', className)}>
      <h2 className="border-b border-line px-4 py-2.5 text-[14px] font-semibold">{titulo}</h2>
      {children}
    </section>
  )
}

function Renglon({ a, texto, n }: { a: string; texto: string; n?: number }) {
  return (
    <li>
      <Link to={a} className="flex min-h-11 items-center gap-3 px-4 py-2 text-[13.5px] hover:bg-muted">
        <span className="flex-1">{texto}</span>
        {n === undefined ? null : n > 0 ? (
          <span className="num rounded-full bg-warning-soft px-2.5 text-[12px] font-semibold text-warning-ink">{n}</span>
        ) : (
          <span className="text-[12px] text-ink-soft">al día</span>
        )}
      </Link>
    </li>
  )
}

function Contacto({ v, marcar, marcando }: { v: Vencimiento; marcar: () => void; marcando: boolean }) {
  const tel = primerTelefono(v.telCliente)
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="w-36 shrink-0">
        <div className={cn('text-[13.5px] font-bold', v.dias <= 15 ? 'text-danger' : v.dias <= 30 ? 'text-warning-ink' : 'text-green-ink')}>{textoDias(v.dias)}</div>
        <div className="num text-[12px] text-ink-soft">{fmtFecha(aFecha(v.vence))}</div>
      </div>
      <div className="min-w-52 flex-1">
        <Link to={`/polizas/${v.polizaId}`} className="font-semibold hover:underline">{v.nombreCliente ?? '—'}</Link>
        <div className="truncate text-[12.5px] text-ink-soft" title={v.bien ?? undefined}>
          {[v.nombreRamo, v.bien, v.nombreAseg].filter(Boolean).join(' · ')}
        </div>
        {v.nota && <div className="truncate text-[12.5px] italic">“{v.nota}”</div>}
      </div>
      <div className="flex items-center gap-1.5">
        {tel ? (
          <a href={`tel:${tel.replace(/[^\d+]/g, '')}`} className="num inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-semibold text-navy hover:bg-muted">
            <Phone className="size-4" aria-hidden="true" /> {tel}
          </a>
        ) : (
          <span className="px-2 text-[12px] text-ink-soft">Sin teléfono</span>
        )}
        {admiteMensaje(v.nombreRamo, v.nombreProd) && (
          <MensajeCliente
            cliente={v.nombreCliente}
            telefono={v.telCliente}
            redactar={(r, ahora, t) => mensajeSeguro({ cliente: v.nombreCliente, ramo: v.nombreRamo, producto: v.nombreProd, aseguradora: v.nombreAseg, nroPoliza: v.nroPoliza, bien: v.bien, vence: v.vence, dias: v.dias }, r, ahora, t)}
          />
        )}
        {v.estado === 'P' && (
          <Boton variante="fantasma" tamano="icono" title="Marcar como contactado" aria-label={`Marcar como contactado a ${v.nombreCliente ?? 'este cliente'}`} disabled={marcando} onClick={marcar}>
            <Check />
          </Boton>
        )}
      </div>
    </li>
  )
}

/** Inicio como panel del día: las cifras que piden acción y a quién contactar, sin repetir el menú. */
export default function InicioOrdenado() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const u = useSesion()?.usuario
  const admin = esAdmin(u)
  const comisiones = veComisiones(u)
  const casos = useCasosPendientes()
  const eliminaciones = useConteoEliminaciones()
  const comisionesRevisar = useConteoComisionesSospechosas()
  // La misma consulta de la lista de vencimientos, con los mismos ramos marcados.
  const consulta = useQuery({ queryKey: [...CLAVE_VENCIMIENTOS, 'lista', 'defecto'], queryFn: () => listarVencimientos(), staleTime: 60_000 })
  const filas = consulta.data ? filtrarPorRamo(consulta.data, leerSesion<MarcasRamo>('ramosVencimientos', {}), (x) => x.nombreRamo) : undefined
  const resumen = filas && resumir(filas)
  const ahora = new Date()
  const h = hoy()
  const hoyIso = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`
  const [vista, setVista] = useState<VistaContacto>('porVencer')
  const lista = paraContactar(filas ?? [], vista, hoyIso)
  const agendadas = paraContactar(filas ?? [], 'llamar', hoyIso).length

  const seguimiento = useMutation({
    mutationFn: (d: { v: Vencimiento; estado: EstadoSeguimiento }) => guardarSeguimiento(d.v.polizaId, d.estado, d.v.nota, d.v.proximoContacto),
    onSuccess: (_r, d) => {
      void qc.invalidateQueries({ queryKey: CLAVE_VENCIMIENTOS })
      if (d.estado === 'C') {
        toast.success(`${d.v.nombreCliente ?? 'Cliente'}: marcado como contactado.`, { action: { label: 'Deshacer', onClick: () => seguimiento.mutate({ v: d.v, estado: 'P' }) } })
      }
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo guardar el seguimiento')),
  })

  const [busqueda, setBusqueda] = useState('')
  const buscar = (e: FormEvent) => {
    e.preventDefault()
    if (!busqueda.trim()) return
    // Pólizas abre con esta búsqueda y sin los filtros que hubieran quedado de antes.
    guardarSesion('polizas.texto', busqueda.trim())
    guardarSesion('polizas.cliente', '')
    for (const k of ['aseg', 'ramo', 'prod', 'asesor']) guardarSesion(`polizas.${k}`, null)
    navigate('/polizas')
  }

  const hora = ahora.getHours()
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'
  const nombre = nombrePropio((u?.nombre_usuario || u?.apodo_usuario || '').split(' ')[0] ?? '')
  const fecha = ahora.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <Contenido className="flex max-w-7xl flex-col gap-4">
      <header className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-navy">{saludo}{nombre ? `, ${nombre}` : ''}</h1>
          <p className="text-[13px] text-ink-soft first-letter:uppercase">{fecha}</p>
        </div>
        <form onSubmit={buscar} role="search" className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <Input className="pl-9" aria-label="Buscar en pólizas" placeholder="Buscar placa, cliente o póliza" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </form>
        <Link to="/polizas/nueva" className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-navy px-4 font-semibold text-white hover:bg-navy-dark">
          <FilePlus2 className="size-4" aria-hidden="true" /> Nueva póliza
        </Link>
      </header>

      {/* Las líneas entre cifras son el fondo que asoma por la separación. */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
        <Cifra a="/polizas/vencimientos?sem=vencida" n={resumen?.vencidas} texto="vencidas sin cerrar" tono="text-danger" />
        <Cifra a="/polizas/vencimientos?sem=rojo" n={resumen?.rojo} texto="vencen en 15 días o menos" tono="text-danger" />
        <Cifra a="/polizas/vencimientos?sem=ambar" n={resumen?.ambar} texto="vencen en 16 a 30 días" tono="text-warning-ink" />
        <Cifra a="/polizas/vencimientos?sem=verde" n={resumen?.verde} texto="con más de 30 días" tono="text-green-ink" />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel titulo="Para contactar">
          <div className="flex flex-wrap gap-2 border-b border-line px-4 py-2.5">
            <Chip activo={vista === 'porVencer'} onClick={() => setVista('porVencer')}>Por vencer</Chip>
            <Chip activo={vista === 'vencidas'} onClick={() => setVista('vencidas')}>Ya vencidas</Chip>
            <Chip activo={vista === 'llamar'} onClick={() => setVista('llamar')}>Volver a llamar ({agendadas})</Chip>
          </div>
          {consulta.isError && !consulta.data ? (
            <div className="p-4"><MensajeError error={causaAmigable(consulta.error, 'No se pudieron cargar los vencimientos')} /></div>
          ) : !filas ? (
            <Cargando texto="Buscando vencimientos…" />
          ) : lista.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13.5px] text-ink-soft">
              {vista === 'llamar' ? 'No hay llamadas agendadas para hoy.' : 'Nadie pendiente por contactar en esta lista.'}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {lista.slice(0, MAXIMO).map((v) => <Contacto key={v.polizaId} v={v} marcando={seguimiento.isPending} marcar={() => seguimiento.mutate({ v, estado: 'C' })} />)}
            </ul>
          )}
          <div className="border-t border-line px-4 py-2.5 text-[13px]">
            <Link to="/polizas/vencimientos" className={enlace}>
              Ver todos los vencimientos{lista.length > MAXIMO ? ` (${lista.length - MAXIMO} más en esta lista)` : ''}
            </Link>
          </div>
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel titulo="Por revisar">
            <ul className="divide-y divide-line">
              <Renglon a="/casos" texto="Casos por revisar" n={casos.data ?? 0} />
              {admin && <Renglon a="/polizas/eliminaciones" texto="Eliminaciones por autorizar" n={eliminaciones.data ?? 0} />}
              {comisiones && <Renglon a="/polizas/comisiones-revisar" texto="Comisiones por revisar" n={comisionesRevisar.data ?? 0} />}
            </ul>
          </Panel>
          <Panel titulo="Ir a">
            <ul className="divide-y divide-line">
              <Renglon a="/polizas/soat" texto="SOAT de los vehículos" />
              <Renglon a="/polizas" texto="Pólizas" />
              <Renglon a={admin ? '/tablero' : '/reportes'} texto={admin ? 'Tablero gerencial' : 'Reportes'} />
              {comisiones && <Renglon a="/comisiones" texto="Reportes de comisiones" />}
              {comisiones && <Renglon a="/facturas" texto="Facturas" />}
            </ul>
          </Panel>
          <p className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[13px]">
            <span className="text-ink-soft">Ajustes:</span>
            <Link to="/catalogos" className={enlace}>Catálogos</Link>
            {admin && <Link to="/mensajes" className={enlace}>Mensajes</Link>}
            {admin && ES_PRUEBAS && <Link to="/empresa" className={enlace}>Empresa</Link>}
            {admin && <Link to="/consumo" className={enlace}>Consumo de IA</Link>}
          </p>
        </div>
      </div>
    </Contenido>
  )
}
