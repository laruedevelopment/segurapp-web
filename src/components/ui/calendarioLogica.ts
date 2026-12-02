// Cuentas del calendario por mes (sin React).

export const moverMes = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1)

/** Casillas del mes empezando en lunes; null = hueco antes del día 1. */
export function celdasDelMes(d: Date): (Date | null)[] {
  const anio = d.getFullYear()
  const mes = d.getMonth()
  const huecos = (new Date(anio, mes, 1).getDay() + 6) % 7
  const dias = new Date(anio, mes + 1, 0).getDate()
  return [...Array<null>(huecos).fill(null), ...Array.from({ length: dias }, (_, i) => new Date(anio, mes, i + 1))]
}

/** Años de la lista: desde 1930 (fechas de nacimiento y pólizas antiguas) hasta 10 adelante, incluyendo el visible. */
export function aniosDelSelector(visible: number, actual: number): number[] {
  const desde = Math.min(1930, visible)
  const hasta = Math.max(actual + 10, visible)
  return Array.from({ length: hasta - desde + 1 }, (_, i) => hasta - i)
}
