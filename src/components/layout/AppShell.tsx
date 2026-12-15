import { useQuery } from '@tanstack/react-query'
import { cargarEmpresa } from '@/datos/empresa'
import { useEmpresa } from '@/lib/empresa'
import { useState, type ReactNode } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { Dialog } from 'radix-ui'
import { AlarmClock, AlertTriangle, BarChart3, BellRing, Building2, CarFront, ClipboardCheck, FilePlus2, FileSpreadsheet, FolderOpen, Home, Gauge, LayoutDashboard, LogOut, Menu, MessageSquareText, KeyRound, ShieldCheck, PanelLeftClose, PanelLeftOpen, ReceiptText, Trash2, WalletCards, X } from 'lucide-react'
import { useCasosPendientes } from '@/datos/casos'
import { useConteoComisionesSospechosas } from '@/datos/comisionesRevision'
import { useConteoEliminaciones } from '@/datos/eliminacion'
import { cerrarSesion, esAdmin, useSesion, veComisiones } from '@/lib/sesion'
import { ES_PRUEBAS, MODO_DEMO } from '@/lib/supabase'
import { CLAVE_PROPIA, EN_REVISION, MENU_Y_GUIA, NOVEDADES, RECORDATORIOS_OFERTA, SARLAFT, SOAT_RTM } from '@/lib/novedades'
import { DialogoCambiarClave } from '@/components/DialogosClave'
import { useNivel } from '@/datos/permisos'
import { cn } from '@/lib/utils'
import { MenuLateral, type ItemMenu } from './MenuLateral'

const CLAVE_MENU = 'segurapp.menu.colapsado'

function leerColapsado() {
  try {
    return localStorage.getItem(CLAVE_MENU) === '1'
  } catch {
    return false
  }
}

export function AppShell() {
  const empresa = useEmpresa()
  // Datos de la empresa de esta base (solo en pruebas por ahora; sin tabla o con error, quedan los de siempre).
  useQuery({ queryKey: ['empresa'], queryFn: cargarEmpresa, enabled: ES_PRUEBAS, staleTime: 5 * 60_000, retry: false })
  const sesion = useSesion()
  const navigate = useNavigate()
  const [menuMovil, setMenuMovil] = useState(false)
  const [cambiandoClave, setCambiandoClave] = useState(false)
  const [colapsado, setColapsado] = useState(leerColapsado)
  const alternarMenu = () =>
    setColapsado((c) => {
      try {
        localStorage.setItem(CLAVE_MENU, c ? '0' : '1')
      } catch {
        /* sin almacenamiento: solo dura esta sesión */
      }
      return !c
    })
  const usuario = sesion?.usuario
  // La contraseña que dio un administrador es temporal: hay que cambiarla antes de usar la aplicación.
  const claveObligatoria = CLAVE_PROPIA && usuario?.clave_temporal === true
  const casos = useCasosPendientes()
  const comisionesRevisar = useConteoComisionesSospechosas()
  const eliminaciones = useConteoEliminaciones()
  const nivelSarlaft = useNivel('sarlaft', SARLAFT)

  const items: ItemMenu[] = [
    { a: '/', texto: 'Inicio', icono: <Home /> },
    // El menú lleva las mismas opciones que el Inicio.
    { a: '/polizas/nueva', texto: 'Nueva póliza', icono: <FilePlus2 />, visible: NOVEDADES },
    { a: '/polizas', texto: 'Pólizas', icono: <ReceiptText />, excluir: ['/polizas/eliminaciones', ...(NOVEDADES ? ['/polizas/nueva', '/polizas/vencimientos', '/polizas/soat', '/polizas/comisiones-revisar'] : [])] },
    { a: '/polizas/vencimientos', texto: 'Vencimientos', icono: <AlarmClock />, visible: NOVEDADES },
    { a: '/polizas/soat', texto: SOAT_RTM ? 'SOAT/RTM' : 'SOAT', icono: <CarFront />, visible: NOVEDADES },
    { a: '/recordatorios', texto: 'Recordatorios', icono: <BellRing />, visible: RECORDATORIOS_OFERTA },
    { a: '/sarlaft', texto: 'SARLAFT', icono: <ShieldCheck />, visible: nivelSarlaft === 'V' || nivelSarlaft === 'E' },
    { a: '/catalogos', texto: 'Catálogos', icono: <FolderOpen /> },
    // Con las novedades, el administrador tiene un solo tablero; los demás roles siguen con Reportes.
    { a: '/reportes', texto: 'Reportes', icono: <BarChart3 />, visible: !(NOVEDADES && esAdmin(usuario)) },
    { a: '/comisiones', texto: 'Reportes de Comisiones', icono: <WalletCards />, visible: veComisiones(usuario) },
    { a: '/facturas', texto: 'Facturas', icono: <FileSpreadsheet />, visible: veComisiones(usuario) },
    { a: '/casos', texto: 'Casos por revisar', icono: <ClipboardCheck />, contador: casos.data },
    {
      a: '/polizas/eliminaciones',
      texto: 'Eliminaciones por autorizar',
      icono: <Trash2 />,
      visible: esAdmin(usuario),
      contador: eliminaciones.data,
    },
    {
      a: '/polizas/comisiones-revisar',
      texto: 'Comisiones por revisar',
      icono: <AlertTriangle />,
      visible: NOVEDADES && veComisiones(usuario) && (comisionesRevisar.data ?? 0) > 0,
      contador: comisionesRevisar.data,
    },
    { a: '/mensajes', texto: 'Mensajes', icono: <MessageSquareText />, visible: EN_REVISION && esAdmin(usuario) },
    { a: '/permisos', texto: 'Permisos', icono: <KeyRound />, visible: SARLAFT && esAdmin(usuario) },
    { a: '/consumo', texto: 'Consumo de IA', icono: <Gauge />, visible: esAdmin(usuario) },
    { a: '/dashboard', texto: 'Dashboard gerencial', icono: <LayoutDashboard />, visible: esAdmin(usuario) && !NOVEDADES },
    { a: '/empresa', texto: 'Datos de la empresa', icono: <Building2 />, visible: esAdmin(usuario) && ES_PRUEBAS },
    { a: '/tablero', texto: MODO_DEMO || NOVEDADES ? 'Tablero gerencial' : 'Tablero gerencial (nuevo)', icono: <LayoutDashboard />, visible: esAdmin(usuario) },
  ]

  const salir = () => {
    cerrarSesion()
    navigate('/login', { replace: true })
  }

  const menuDe = (c: boolean) => <MenuLateral opciones={items} agrupado={MENU_Y_GUIA} colapsado={c} alElegir={() => setMenuMovil(false)} />

  const pieDe = (c: boolean) =>
    usuario && (
    <div className={cn('flex border-t border-line p-3', c ? 'flex-col items-center gap-2' : 'items-center gap-3')}>
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-green-soft font-bold text-green-ink">
        {usuario.apodo_usuario.slice(0, 1)}
      </div>
      {!c && (
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{usuario.apodo_usuario}</div>
        <div className="truncate text-[12px] text-ink-soft">
          {esAdmin(usuario) ? 'Administrador' : usuario.rol === 'S' ? 'Comisiones' : 'Digitador'}
        </div>
      </div>
      )}
      {CLAVE_PROPIA && (
        <button
          type="button"
          onClick={() => setCambiandoClave(true)}
          title="Cambiar mi contraseña"
          aria-label="Cambiar mi contraseña"
          className="flex size-11 items-center justify-center rounded-lg text-ink-soft hover:bg-muted hover:text-navy"
        >
          <KeyRound className="size-4" />
        </button>
      )}
      <button
        type="button"
        onClick={salir}
        title="Cerrar sesión"
        aria-label="Cerrar sesión"
        className="flex size-11 items-center justify-center rounded-lg text-ink-soft hover:bg-muted hover:text-danger"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  )

  const marcaDe = (c: boolean) => (
    <div className={cn('flex items-center gap-3 py-4', c ? 'justify-center px-2' : 'px-4')}>
      <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className={c ? 'h-8 w-auto' : 'h-10 w-auto'} />
      {!c && (
        <div className="min-w-0">
          <div className="font-bold text-navy">SegurApp</div>
          <div className="truncate text-[11px] font-semibold text-green">{empresa.nombreCorto}</div>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex h-full">
      {CLAVE_PROPIA && (claveObligatoria || cambiandoClave) && (
        <DialogoCambiarClave obligatorio={claveObligatoria} onCerrar={() => setCambiandoClave(false)} onSalir={salir} />
      )}
      {/* Menú lateral (escritorio) */}
      <aside className={cn('hidden shrink-0 flex-col border-r border-line bg-surface lg:flex', colapsado ? 'w-[68px]' : 'w-64')}>
        {marcaDe(colapsado)}
        {menuDe(colapsado)}
        <button
          type="button"
          onClick={alternarMenu}
          title={colapsado ? 'Mostrar menú' : 'Ocultar menú'}
          aria-label={colapsado ? 'Mostrar menú' : 'Ocultar menú'}
          aria-expanded={!colapsado}
          className={cn(
            'mx-2 mb-2 flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-ink-soft hover:bg-muted hover:text-ink',
            colapsado && 'justify-center px-0',
          )}
        >
          {colapsado ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
          {!colapsado && <span className="font-semibold">Ocultar menú</span>}
        </button>
        {pieDe(colapsado)}
      </aside>

      {/* Menú móvil: Radix da Escape, foco atrapado, role="dialog" y devuelve el foco al botón. */}
      <Dialog.Root open={menuMovil} onOpenChange={setMenuMovil}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40 lg:hidden" />
          <Dialog.Content
            aria-modal="true"
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-surface shadow-xl focus:outline-none lg:hidden"
          >
            <Dialog.Title className="sr-only">Menú de navegación</Dialog.Title>
            <div className="flex items-center">
              <div className="flex-1">{marcaDe(false)}</div>
              <Dialog.Close asChild>
                <button type="button" aria-label="Cerrar menú" className="mr-3 flex size-11 items-center justify-center rounded-lg hover:bg-muted">
                  <X className="size-5" />
                </button>
              </Dialog.Close>
            </div>
            {menuDe(false)}
            {pieDe(false)}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex min-w-0 flex-1 flex-col">
        {ES_PRUEBAS && !MODO_DEMO && (
          <div className="bg-warning-ink px-4 py-1 text-center text-[12px] font-bold tracking-wide text-white">
            AMBIENTE DE PRUEBAS — los datos no son reales
          </div>
        )}
        <header className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2 lg:hidden">
          <button
            type="button"
            aria-label="Abrir menú"
            className="flex size-11 items-center justify-center rounded-lg hover:bg-muted"
            onClick={() => setMenuMovil(true)}
          >
            <Menu className="size-5" />
          </button>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="h-7" />
          <span className="font-bold text-navy">SegurApp</span>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** Encabezado estándar de cada página: título, subtítulo y acciones. */
export function EncabezadoPagina({
  titulo,
  subtitulo,
  acciones,
  volver,
}: {
  titulo: ReactNode
  subtitulo?: ReactNode
  acciones?: ReactNode
  volver?: string
}) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
      {volver && (
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(volver))}
          className="rounded-lg p-2 text-ink-soft hover:bg-muted hover:text-ink"
          aria-label="Volver"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold">{titulo}</h1>
        {subtitulo && <div className="text-[13px] text-ink-soft">{subtitulo}</div>}
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </div>
  )
}

/** Contenedor del contenido de una página con márgenes estándar. */
export function Contenido({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-[1600px] p-4 sm:p-6', className)}>{children}</div>
}
