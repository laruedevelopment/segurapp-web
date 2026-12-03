import { describe, expect, it } from 'vitest'
import { filtrarPorRamo, marcarTodos, partirMarcas, ramoVisible, ramosDe } from './ramosVencimientosLogica'

const filas = [{ r: 'LIVIANOS' }, { r: 'LIVIANOS' }, { r: 'CUMPLIMIENTO' }, { r: 'HOGAR' }, { r: null }]
const de = (f: { r: string | null }) => f.r

describe('ramos en vencimientos', () => {
  it('arranca con todo menos cumplimiento', () => {
    expect(filtrarPorRamo(filas, {}, de).map(de)).toEqual(['LIVIANOS', 'LIVIANOS', 'HOGAR', null])
  })
  it('se puede mostrar cumplimiento y ocultar otro', () => {
    expect(ramoVisible({ CUMPLIMIENTO: true }, 'CUMPLIMIENTO')).toBe(true)
    expect(ramoVisible({ HOGAR: false }, 'HOGAR')).toBe(false)
  })
  it('lista cumplimiento de primero y luego por cantidad', () => {
    expect(ramosDe(filas, de).map((x) => [x.nombre, x.n])).toEqual([['CUMPLIMIENTO', 1], ['LIVIANOS', 2], ['HOGAR', 1], ['Sin ramo', 1]])
  })
  it('la técnico-mecánica arranca sin marcar', () => {
    expect(ramoVisible({}, 'TÉCNICO-MECÁNICA')).toBe(false)
    expect(ramoVisible({ 'TÉCNICO-MECÁNICA': true }, 'TÉCNICO-MECÁNICA')).toBe(true)
  })
  it('la marca de la técnico-mecánica no se guarda', () => {
    expect(partirMarcas({ HOGAR: false, 'TÉCNICO-MECÁNICA': true })).toEqual({ guardar: { HOGAR: false }, deAhora: { 'TÉCNICO-MECÁNICA': true } })
  })
  it('todos y ninguno', () => {
    const ramos = ramosDe(filas, de)
    expect(filtrarPorRamo(filas, marcarTodos(ramos, true), de)).toHaveLength(5)
    expect(filtrarPorRamo(filas, marcarTodos(ramos, false), de)).toHaveLength(0)
  })
})
