import { describe, expect, it } from 'vitest'
import { porcentaje, porcentajeEstimado, segundosRestantes, textoAvance } from './progresoLogica'

describe('progreso de carga', () => {
  it('porcentaje real, sin pasar de 99 mientras carga', () => {
    expect(porcentaje(0, 1000)).toBe(0)
    expect(porcentaje(500, 1000)).toBe(50)
    expect(porcentaje(1200, 1000)).toBe(99)
    expect(porcentaje(5, null)).toBeNull()
  })
  it('estimado: crece y nunca llega al final', () => {
    expect(porcentajeEstimado(0, 20)).toBe(0)
    expect(porcentajeEstimado(10, 20)).toBeGreaterThan(40)
    expect(porcentajeEstimado(10, 20)).toBeLessThan(porcentajeEstimado(20, 20))
    expect(porcentajeEstimado(999, 20)).toBeLessThanOrEqual(95)
  })
  it('tiempo restante según el ritmo', () => {
    expect(segundosRestantes(10_000, 30_000, 5)).toBe(10)
    expect(segundosRestantes(1_000, 30_000, 0.5)).toBeNull()
    expect(textoAvance(10_000, 30_000, 5)).toBe('10.000 de 30.000 pólizas · faltan unos 10 s')
    expect(textoAvance(0, null, 0)).toBe('Conectando…')
  })
})
