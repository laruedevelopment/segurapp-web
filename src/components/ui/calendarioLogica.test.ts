import { describe, expect, it } from 'vitest'
import { aniosDelSelector, celdasDelMes, moverMes } from './calendarioLogica'

describe('calendario por mes', () => {
  it('empieza en lunes', () => {
    const c = celdasDelMes(new Date(2026, 11, 1)) // 1 de diciembre de 2026: martes
    expect(c[0]).toBeNull()
    expect(c[1]?.getDate()).toBe(1)
    expect(c.filter(Boolean)).toHaveLength(31)
  })
  it('cambia de año al pasar de diciembre', () => {
    expect(moverMes(new Date(2026, 11, 15), 1)).toEqual(new Date(2027, 0, 1))
    expect(moverMes(new Date(2026, 0, 31), -1)).toEqual(new Date(2025, 11, 1))
  })
  it('lista de años', () => {
    const a = aniosDelSelector(2026, 2026)
    expect(a[0]).toBe(2036)
    expect(a.at(-1)).toBe(1930)
    expect(aniosDelSelector(1900, 2026)).toContain(1900)
  })
})
