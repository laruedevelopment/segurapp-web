import type { ReactNode } from 'react'
import { AlertTriangle, BarChart3, BellRing, Building2, CarFront, ClipboardCheck, FilePlus2, FileSpreadsheet, FolderOpen, Gauge, LayoutDashboard, MessageSquareText, ReceiptText, Trash2, WalletCards } from 'lucide-react'
import { useCasosPendientes } from '@/datos/casos'
import { useConteoComisionesSospechosas } from '@/datos/comisionesRevision'
import { useConteoEliminaciones } from '@/datos/eliminacion'
import { useConteoRecordatoriosOferta } from '@/datos/recordatoriosOferta'
import { detalleEnInicio } from '@/datos/recordatoriosOfertaLogica'
import { useConteoVencimientos } from '@/datos/vencimientos'
import TarjetaSoat from '@/paginas/polizas/TarjetaSoat'
import TarjetaVencimientos from '@/paginas/polizas/TarjetaVencimientos'
import { EN_REVISION, RECORDATORIOS_OFERTA, SOAT_EN_INICIO } from '@/lib/novedades'
import { esAdmin, useSesion, veComisiones } from '@/lib/sesion'
import { ES_PRUEBAS } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { Acceso } from './Acceso'

function Seccion({ titulo, className, children }: { titulo: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-2', className)} aria-label={titulo}>
      <h2 className="text-[12px] font-bold tracking-wide text-ink-soft uppercase">{titulo}</h2>
      {children}
    </section>
  )
}

/** Inicio con los mismos grupos del menú: primero el trabajo del día, luego pendientes, comisiones y ajustes. */
export default function InicioOrdenado() {
  const u = useSesion()?.usuario
  const admin = esAdmin(u)
  const comisiones = veComisiones(u)
  const casos = useCasosPendientes()
  const eliminaciones = useConteoEliminaciones()
  const comisionesRevisar = useConteoComisionesSospechosas()
  const vencimientos = useConteoVencimientos()
  const recordatorios = useConteoRecordatoriosOferta(RECORDATORIOS_OFERTA)

  return (
    <div className="flex flex-col gap-6">
      <Seccion titulo="Trabajo del día">
        <div className={cn('grid gap-3 sm:grid-cols-2', SOAT_EN_INICIO ? 'xl:grid-cols-3' : 'xl:grid-cols-4')}>
          <Acceso a="/polizas/nueva" icono={<FilePlus2 />} titulo="Nueva póliza" detalle="A mano o desde el PDF con IA" color="bg-green-soft text-green" />
          <Acceso a="/polizas" icono={<ReceiptText />} titulo="Pólizas" detalle="Buscar y editar" color="bg-navy-soft text-navy" />
          {!SOAT_EN_INICIO && <Acceso a="/polizas/soat" icono={<CarFront />} titulo="SOAT" detalle="Vencidos y por vencer" color="bg-warning-soft text-warning" />}
          {admin ? (
            <Acceso a="/tablero" icono={<LayoutDashboard />} titulo="Tablero gerencial" detalle="Cifras, detalle y Excel" color="bg-green-soft text-green" />
          ) : (
            <Acceso a="/reportes" icono={<BarChart3 />} titulo="Reportes" detalle="Tablero y exportar a Excel" color="bg-navy-soft text-navy" />
          )}
        </div>
      </Seccion>

      <div className="grid gap-6 lg:grid-cols-2">
        <Seccion titulo="Vencimientos">
          <TarjetaVencimientos resumen={vencimientos.data} urgentes={vencimientos.data?.urgentes} />
          {SOAT_EN_INICIO && <TarjetaSoat />}
        </Seccion>
        <Seccion titulo="Pendientes">
          <Acceso a="/casos" icono={<ClipboardCheck />} titulo="Casos por revisar" detalle="Pagos, pólizas o comisiones por aclarar" color="bg-warning-soft text-warning" contador={casos.data} />
          {admin && (
            <Acceso a="/polizas/eliminaciones" icono={<Trash2 />} titulo="Eliminaciones por autorizar" detalle="Decida si se borran o vuelven" color="bg-danger-soft text-danger" contador={eliminaciones.data} />
          )}
          {comisiones && (comisionesRevisar.data ?? 0) > 0 && (
            <Acceso a="/polizas/comisiones-revisar" icono={<AlertTriangle />} titulo="Comisiones por revisar" detalle="% de comisión mayor a 100 %" color="bg-warning-soft text-warning" contador={comisionesRevisar.data} />
          )}
          {RECORDATORIOS_OFERTA && (
            <Acceso
              a="/recordatorios"
              icono={<BellRing />}
              titulo="Recordatorios"
              detalle={detalleEnInicio(recordatorios.data?.pendientes ?? 0, recordatorios.data?.porAtender ?? 0)}
              color="bg-navy-soft text-navy"
              contador={recordatorios.data?.porAtender}
            />
          )}
        </Seccion>
      </div>

      {comisiones && (
        <Seccion titulo="Comisiones">
          <div className="grid gap-3 sm:grid-cols-2">
            <Acceso a="/comisiones" icono={<WalletCards />} titulo="Reportes de Comisiones" detalle="Registrar abonos y pagos" color="bg-warning-soft text-warning" />
            <Acceso a="/facturas" icono={<FileSpreadsheet />} titulo="Facturas" detalle="Cuentas de cobro" color="bg-warning-soft text-warning" />
          </div>
        </Seccion>
      )}

      <Seccion titulo="Ajustes">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Acceso a="/catalogos" icono={<FolderOpen />} titulo="Catálogos" detalle={admin ? 'Clientes, productos y más' : 'Clientes y productos'} color="bg-green-soft text-green" />
          {admin && EN_REVISION && <Acceso a="/mensajes" icono={<MessageSquareText />} titulo="Mensajes" detalle="Textos para los clientes" color="bg-navy-soft text-navy" />}
          {admin && ES_PRUEBAS && <Acceso a="/empresa" icono={<Building2 />} titulo="Datos de la empresa" detalle="Nombre, NIT y contacto" color="bg-navy-soft text-navy" />}
          {admin && <Acceso a="/consumo" icono={<Gauge />} titulo="Consumo de IA" detalle="Cuánto se usa y cuesta" color="bg-navy-soft text-navy" />}
        </div>
      </Seccion>
    </div>
  )
}
