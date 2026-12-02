import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, CarFront, BarChart3, ChevronRight, ClipboardCheck, FilePlus2, FileSpreadsheet, Gauge, Target, FolderOpen, LayoutDashboard, ReceiptText, Trash2, WalletCards } from 'lucide-react'
import { Contenido } from '@/components/layout/AppShell'
import { useCasosPendientes } from '@/datos/casos'
import { useConteoComisionesSospechosas } from '@/datos/comisionesRevision'
import { useConteoVencimientos } from '@/datos/vencimientos'
import TarjetaVencimientos from '@/paginas/polizas/TarjetaVencimientos'
import { useConteoEliminaciones } from '@/datos/eliminacion'
import { ES_PRUEBAS, MODO_DEMO } from '@/lib/supabase'
import { esAdmin, useSesion, veComisiones } from '@/lib/sesion'
import { cn } from '@/lib/utils'
import { NOVEDADES } from '@/lib/novedades'

function Acceso({ a, icono, titulo, detalle, color, contador }: { a: string; icono: ReactNode; titulo: string; detalle: string; color: string; contador?: number }) {
  return (
    <Link
      to={a}
      className="group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-shadow hover:shadow-md"
    >
      <div className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl [&_svg]:size-6', color)}>{icono}</div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{titulo}</div>
        <div className="text-[13px] text-ink-soft">{detalle}</div>
      </div>
      {(contador ?? 0) > 0 && (
        <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning-ink">
          <span aria-hidden="true">{contador}</span>
          <span className="sr-only">{contador === 1 ? '1 pendiente' : `${contador} pendientes`}</span>
        </span>
      )}
      <ChevronRight className="size-5 text-ink-soft transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

export default function Inicio() {
  const sesion = useSesion()
  const u = sesion?.usuario
  const hora = new Date().getHours()
  const casos = useCasosPendientes()
  const eliminaciones = useConteoEliminaciones()
  const comisionesRevisar = useConteoComisionesSospechosas()
  const vencimientos = useConteoVencimientos()
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <Contenido className="max-w-4xl">
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-navy to-navy-dark p-6 text-white">
        <div className="text-[13px] font-semibold text-white/70">{saludo},</div>
        <div className="text-2xl font-bold">{u?.nombre_usuario || u?.apodo_usuario}</div>
        <div className="mt-1 text-[13px] text-white/70">¿Qué desea hacer hoy?</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Acceso a="/polizas/nueva" icono={<FilePlus2 />} titulo="Nueva póliza" detalle="Digitar a mano o desde el PDF con IA" color="bg-green-soft text-green" />
        <Acceso a="/polizas" icono={<ReceiptText />} titulo="Pólizas" detalle="Buscar, editar y controlar vencimientos" color="bg-navy-soft text-navy" />
        <Acceso
          a="/catalogos"
          icono={<FolderOpen />}
          titulo="Catálogos"
          detalle={esAdmin(u) ? 'Clientes, asesores, aseguradoras, ramos, productos y más' : 'Clientes, aseguradoras, ramos y productos'}
          color="bg-green-soft text-green"
        />
        <TarjetaVencimientos resumen={vencimientos.data} urgentes={vencimientos.data?.urgentes} />
        <Acceso a="/polizas/soat" icono={<CarFront />} titulo="SOAT de los vehículos" detalle="Quién no tiene SOAT, a quién se le venció o vence pronto" color="bg-warning-soft text-warning" />
        {!(NOVEDADES && esAdmin(u)) && (
          <Acceso a="/reportes" icono={<BarChart3 />} titulo="Reportes" detalle="Tablero y exportar a Excel" color="bg-navy-soft text-navy" />
        )}
        <Acceso
          a="/casos"
          icono={<ClipboardCheck />}
          titulo="Casos por revisar"
          detalle="Pagos, pólizas o comisiones dudosas que hay que aclarar"
          color="bg-warning-soft text-warning"
          contador={casos.data}
        />
        {veComisiones(u) && (
          <Acceso a="/comisiones" icono={<WalletCards />} titulo="Reportes de Comisiones" detalle="Registrar abonos y pagos de comisiones" color="bg-warning-soft text-warning" />
        )}
        {veComisiones(u) && (
          <Acceso a="/facturas" icono={<FileSpreadsheet />} titulo="Facturas" detalle="Cuentas de cobro de los reportes de comisiones" color="bg-warning-soft text-warning" />
        )}
        {esAdmin(u) && (
          <Acceso a="/consumo" icono={<Gauge />} titulo="Consumo de IA" detalle="Cuánto se lee con IA y cuánto cuesta, por día y por mes" color="bg-navy-soft text-navy" />
        )}
        {ES_PRUEBAS && (
          <Acceso a="/oportunidades" icono={<Target />} titulo="Oportunidades SECOP" detalle="Contratos públicos nuevos: posibles clientes de pólizas" color="bg-green-soft text-green" />
        )}
        {esAdmin(u) && !NOVEDADES && (
          <Acceso a="/dashboard" icono={<LayoutDashboard />} titulo="Dashboard gerencial" detalle="Producción, cartera, renovaciones y metas" color="bg-green-soft text-green" />
        )}
        {esAdmin(u) && (
          <Acceso a="/tablero" icono={<LayoutDashboard />} titulo={MODO_DEMO || NOVEDADES ? 'Tablero gerencial' : 'Tablero gerencial (nuevo)'} detalle="El Power BI recreado y mejorado: valor y prima por dimensión, detalle y vencimientos" color="bg-green-soft text-green" />
        )}
        {veComisiones(u) && (comisionesRevisar.data ?? 0) > 0 && (
          <Acceso
            a="/polizas/comisiones-revisar"
            icono={<AlertTriangle />}
            titulo="Comisiones por revisar"
            detalle="Pólizas con un % de comisión mayor a 100 %: revíselas y corríjalas si hace falta"
            color="bg-warning-soft text-warning"
            contador={comisionesRevisar.data}
          />
        )}
        {esAdmin(u) && (
          <Acceso
            a="/polizas/eliminaciones"
            icono={<Trash2 />}
            titulo="Eliminaciones por autorizar"
            detalle="Pólizas que pidieron eliminar: decida si se borran o vuelven"
            color="bg-danger-soft text-danger"
            contador={eliminaciones.data}
          />
        )}
      </div>
    </Contenido>
  )
}
