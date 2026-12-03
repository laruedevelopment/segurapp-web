// Qué ramos se ven en las listas de vencimientos. Todos arrancan marcados menos Cumplimiento, que
// normalmente no se gestiona como renovación, y la técnico-mecánica (se muestran con un clic).

/** Marcas que el usuario cambió: ramo → visible. Lo que no esté aquí sigue la regla por defecto. */
export type MarcasRamo = Record<string, boolean>

export const SIN_RAMO = 'Sin ramo'
export const nombreRamo = (r: string | null | undefined) => r?.trim() || SIN_RAMO

export const apagadoPorDefecto = (ramo: string) => /CUMPLIMIENTO|T[EÉ]CNICO-MEC[AÁ]NICA/i.test(ramo)

export const ramoVisible = (marcas: MarcasRamo, ramo: string | null | undefined) => {
  const n = nombreRamo(ramo)
  return marcas[n] ?? !apagadoPorDefecto(n)
}

export function filtrarPorRamo<T>(filas: T[], marcas: MarcasRamo, ramo: (f: T) => string | null | undefined): T[] {
  return filas.filter((f) => ramoVisible(marcas, ramo(f)))
}

/** Ramos presentes con su cantidad: primero los que arrancan apagados, luego los de más pólizas. */
export function ramosDe<T>(filas: T[], ramo: (f: T) => string | null | undefined): { nombre: string; n: number }[] {
  const m = new Map<string, number>()
  for (const f of filas) {
    const k = nombreRamo(ramo(f))
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m]
    .map(([nombre, n]) => ({ nombre, n }))
    .sort((a, b) => Number(apagadoPorDefecto(b.nombre)) - Number(apagadoPorDefecto(a.nombre)) || b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'))
}

export const marcarTodos = (ramos: { nombre: string }[], visible: boolean): MarcasRamo => Object.fromEntries(ramos.map((r) => [r.nombre, visible]))
