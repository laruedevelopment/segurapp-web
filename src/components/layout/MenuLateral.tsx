import { useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { DropdownMenu } from 'radix-ui'
import { ChevronDown, ClipboardList, Settings, WalletCards } from 'lucide-react'
import { cn } from '@/lib/utils'
import { agruparMenu, NOMBRES_GRUPO, type ClaveGrupo } from './menuLogica'

export interface ItemMenu {
  a: string
  texto: string
  icono: ReactNode
  visible?: boolean
  /** Insignia de pendientes (no se muestra si es 0 o no hay dato). */
  contador?: number
  /** Rutas que no cuentan como "dentro" de este ítem (por ser otro ítem del menú). */
  excluir?: string[]
}

const ICONO_GRUPO: Record<ClaveGrupo, ReactNode> = { comisiones: <WalletCards />, pendientes: <ClipboardList />, ajustes: <Settings /> }

const CLAVE_GRUPOS = 'segurapp.menu.grupos'

function leerGrupos(): Partial<Record<ClaveGrupo, boolean>> {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_GRUPOS) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

const base = 'relative flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-2.5 font-semibold transition-colors [&_svg]:size-[18px]'
const apagado = 'text-ink-soft hover:bg-muted hover:text-ink'

function Contador({ n, colapsado }: { n: number | undefined; colapsado: boolean }) {
  if (!n) return null
  return (
    <span className={cn('num rounded-full bg-warning-soft px-2 text-[12px] font-semibold text-warning-ink', colapsado && 'absolute right-0.5 top-0.5 px-1.5 text-[10px] leading-4')}>
      <span aria-hidden="true">{n}</span>
      <span className="sr-only">{n === 1 ? '1 pendiente' : `${n} pendientes`}</span>
    </span>
  )
}

function estaEn(i: ItemMenu, ruta: string) {
  if (i.excluir) return ruta.startsWith(i.a) && !i.excluir.some((x) => ruta.startsWith(x))
  return i.a === '/' ? ruta === '/' : ruta === i.a || ruta.startsWith(`${i.a}/`)
}

function Opcion({ i, colapsado, hija, alElegir }: { i: ItemMenu; colapsado: boolean; hija?: boolean; alElegir: () => void }) {
  const { pathname } = useLocation()
  return (
    <NavLink
      to={i.a}
      end={i.a === '/'}
      onClick={alElegir}
      title={colapsado ? i.texto : undefined}
      aria-label={colapsado ? i.texto : undefined}
      className={cn(base, colapsado && 'justify-center px-0', hija && 'ml-5 min-h-10 py-2 text-[13.5px] [&_svg]:size-4', estaEn(i, pathname) ? 'bg-navy text-white' : apagado)}
    >
      {i.icono}
      {!colapsado && <span className="flex-1">{i.texto}</span>}
      <Contador n={i.contador} colapsado={colapsado} />
    </NavLink>
  )
}

/** Las opciones del menú; con `agrupado`, comisiones, pendientes y ajustes se despliegan. */
export function MenuLateral({ opciones, agrupado, colapsado, alElegir }: { opciones: ItemMenu[]; agrupado: boolean; colapsado: boolean; alElegir: () => void }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  /** Lo que la persona abrió o cerró; sin decisión, se abre el grupo de la pantalla actual. */
  const [decididos, setDecididos] = useState(leerGrupos)
  const alternar = (clave: ClaveGrupo, abierto: boolean) =>
    setDecididos((d) => {
      const n = { ...d, [clave]: !abierto }
      try {
        localStorage.setItem(CLAVE_GRUPOS, JSON.stringify(n))
      } catch {
        /* sin almacenamiento: solo dura esta sesión */
      }
      return n
    })

  return (
    <nav aria-label="Menú principal" className={cn('flex flex-1 flex-col gap-1 overflow-y-auto', colapsado ? 'p-2' : 'p-3')}>
      {!agrupado
        ? opciones.filter((i) => i.visible !== false).map((i) => <Opcion key={i.a} i={i} colapsado={colapsado} alElegir={alElegir} />)
        : agruparMenu(opciones).map((e) => {
            if (e.tipo === 'opcion') return <Opcion key={e.opcion.a} i={e.opcion} colapsado={colapsado} alElegir={alElegir} />
            const nombre = NOMBRES_GRUPO[e.clave]
            const contiene = e.opciones.some((i) => estaEn(i, pathname))
            if (colapsado) {
              // Menú angosto: el grupo se abre al lado.
              return (
                <DropdownMenu.Root key={e.clave}>
                  <DropdownMenu.Trigger title={nombre} aria-label={nombre} className={cn(base, 'justify-center px-0', contiene ? 'bg-navy text-white' : apagado)}>
                    {ICONO_GRUPO[e.clave]}
                    <Contador n={e.contador} colapsado />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content side="right" align="start" sideOffset={8} className="z-50 min-w-60 rounded-xl border border-line bg-surface p-1.5 shadow-xl">
                      <DropdownMenu.Label className="px-3 py-1 text-[12px] font-bold text-ink-soft">{nombre}</DropdownMenu.Label>
                      {e.opciones.map((i) => (
                        <DropdownMenu.Item
                          key={i.a}
                          onSelect={() => {
                            alElegir()
                            navigate(i.a)
                          }}
                          className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-[13.5px] font-semibold outline-none select-none data-[highlighted]:bg-muted [&_svg]:size-4"
                        >
                          {i.icono}
                          <span className="flex-1">{i.texto}</span>
                          <Contador n={i.contador} colapsado={false} />
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              )
            }
            const abierto = decididos[e.clave] ?? contiene
            return (
              <div key={e.clave} className="flex flex-col gap-1">
                <button type="button" aria-expanded={abierto} onClick={() => alternar(e.clave, abierto)} className={cn(base, 'text-left', contiene && !abierto ? 'bg-navy text-white' : apagado)}>
                  {ICONO_GRUPO[e.clave]}
                  <span className="flex-1">{nombre}</span>
                  {!abierto && <Contador n={e.contador} colapsado={false} />}
                  <ChevronDown className={cn('transition-transform', abierto && 'rotate-180')} aria-hidden="true" />
                </button>
                {abierto && e.opciones.map((i) => <Opcion key={i.a} i={i} colapsado={false} hija alElegir={alElegir} />)}
              </div>
            )
          })}
    </nav>
  )
}
