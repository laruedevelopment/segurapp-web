// Cómo se agrupan las opciones del menú lateral. Solo decide el orden y los grupos: qué ve cada
// rol lo define cada opción (`visible`).

export type ClaveGrupo = 'comisiones' | 'pendientes' | 'ajustes'

export const NOMBRES_GRUPO: Record<ClaveGrupo, string> = { comisiones: 'Comisiones', pendientes: 'Pendientes', ajustes: 'Ajustes' }

const GRUPO_DE_RUTA: Record<string, ClaveGrupo> = {
  '/comisiones': 'comisiones',
  '/facturas': 'comisiones',
  '/polizas/comisiones-revisar': 'comisiones',
  '/casos': 'pendientes',
  '/polizas/eliminaciones': 'pendientes',
  '/catalogos': 'ajustes',
  '/mensajes': 'ajustes',
  '/permisos': 'ajustes',
  '/empresa': 'ajustes',
  '/consumo': 'ajustes',
}

/** Lo que va primero, antes de las opciones del día a día. */
const PRIMERO = ['/', '/tablero', '/reportes']

export interface OpcionBase {
  a: string
  visible?: boolean
  contador?: number
}

export type Entrada<T> = { tipo: 'opcion'; opcion: T } | { tipo: 'grupo'; clave: ClaveGrupo; opciones: T[]; contador: number }

/** Opciones sueltas y, al final, los grupos. Un grupo con una sola opción visible se muestra suelto. */
export function agruparMenu<T extends OpcionBase>(opciones: T[]): Entrada<T>[] {
  const visibles = opciones.filter((o) => o.visible !== false)
  const lugar = (o: T) => {
    const i = PRIMERO.indexOf(o.a)
    return i < 0 ? PRIMERO.length : i
  }
  const sueltas: Entrada<T>[] = visibles
    .filter((o) => !GRUPO_DE_RUTA[o.a])
    .sort((a, b) => lugar(a) - lugar(b))
    .map((opcion) => ({ tipo: 'opcion', opcion }))
  const grupos: Entrada<T>[] = (Object.keys(NOMBRES_GRUPO) as ClaveGrupo[]).flatMap((clave): Entrada<T>[] => {
    const suyas = Object.keys(GRUPO_DE_RUTA)
      .filter((ruta) => GRUPO_DE_RUTA[ruta] === clave)
      .flatMap((ruta) => visibles.filter((o) => o.a === ruta))
    if (suyas.length === 0) return []
    if (suyas.length === 1) return [{ tipo: 'opcion', opcion: suyas[0] }]
    return [{ tipo: 'grupo', clave, opciones: suyas, contador: suyas.reduce((s, o) => s + (o.contador ?? 0), 0) }]
  })
  return [...sueltas, ...grupos]
}
