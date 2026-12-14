import { AlertTriangle, CarFront, BarChart3, ClipboardCheck, FilePlus2, FileSpreadsheet, Gauge, FolderOpen, LayoutDashboard, ReceiptText, Trash2, WalletCards } from 'lucide-react'
import { Contenido } from '@/components/layout/AppShell'
import { useCasosPendientes } from '@/datos/casos'
import { useConteoComisionesSospechosas } from '@/datos/comisionesRevision'
import { useConteoVencimientos } from '@/datos/vencimientos'
import TarjetaVencimientos from '@/paginas/polizas/TarjetaVencimientos'
import { useConteoEliminaciones } from '@/datos/eliminacion'
import { MODO_DEMO } from '@/lib/supabase'
import { esAdmin, useSesion, veComisiones } from '@/lib/sesion'
import { BUSQUEDA_RAPIDA, MENU_Y_GUIA, NOVEDADES } from '@/lib/novedades'
import { Acceso } from './Acceso'
import BusquedaRapida from './BusquedaRapida'
import InicioOrdenado from './InicioOrdenado'
import { cn } from '@/lib/utils'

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
    <Contenido className={MENU_Y_GUIA ? 'max-w-7xl' : 'max-w-4xl'}>
      {/* Con el buscador, en el celular el saludo se encoge para que el buscador quede a la mano. */}
      <div className={cn('mb-6 rounded-2xl bg-gradient-to-r from-navy to-navy-dark p-6 text-white', BUSQUEDA_RAPIDA && 'max-sm:mb-4 max-sm:p-4')}>
        <div className="text-[13px] font-semibold text-white/70">{saludo},</div>
        <div className="text-2xl font-bold">{u?.nombre_usuario || u?.apodo_usuario}</div>
        <div className={cn('mt-1 text-[13px] text-white/70', BUSQUEDA_RAPIDA && 'max-sm:hidden')}>¿Qué desea hacer hoy?</div>
      </div>
      {BUSQUEDA_RAPIDA && <BusquedaRapida />}
      {MENU_Y_GUIA ? <InicioOrdenado /> : (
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
        <Acceso a="/polizas/soat" icono={<CarFront />} titulo={NOVEDADES ? 'SOAT' : 'SOAT de los vehículos'} detalle="Quién no tiene SOAT, a quién se le venció o vence pronto" color="bg-warning-soft text-warning" />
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
      )}
    </Contenido>
  )
}
