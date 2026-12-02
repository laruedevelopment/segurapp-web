import { describe, expect, it } from 'vitest'
import type { VehiculoRunt } from '@/datos/runt'
import type { FilaSoat } from '@/datos/soatLogica'
import { ejecutarTanda, pendientesDeRunt } from './runtTandaLogica'

const HOY = new Date(2026, 11, 2)
const fila = (placa: string, estado: FilaSoat['estado']) => ({ placa, estado }) as FilaSoat
const ficha = (placa: string, encontrado: boolean, hace: number) => [placa, { placa, encontrado, consultado_en: new Date(HOY.getTime() - hace * 86_400_000).toISOString() } as VehiculoRunt] as const
const bien = async () => ({ registro: { encontrado: true }, guardado: false })

describe('consulta del RUNT en tanda', () => {
  it('solo pregunta lo que hace falta', () => {
    const filas = [fila('A', 'sin'), fila('B', 'vencido'), fila('C', 'porVencer'), fila('D', 'vigente'), fila('E', 'sin'), fila('F', 'sin'), fila('G', 'vencido')]
    const fichas = new Map([ficha('E', false, 5), ficha('F', false, 30), ficha('G', true, 2)])
    expect(pendientesDeRunt(filas, fichas, HOY).map((f) => f.placa)).toEqual(['A', 'B', 'C', 'F'])
  })
  it('cuenta los resultados', async () => {
    const r = await ejecutarTanda([1, 2, 3, 4], async (n) => {
      if (n === 2) return { registro: { encontrado: false }, guardado: false }
      if (n === 3) throw Object.assign(new Error('RUNT caído'), { estado: 502 })
      return { registro: { encontrado: true }, guardado: n === 4 }
    }, { alAvanzar: () => {}, detener: () => false })
    expect(r).toMatchObject({ total: 4, hechas: 4, encontrados: 1, noEncontrados: 1, fallidas: 1, guardadas: 1, motivo: null })
  })
  it('se detiene sin cupo, tras tres fallas o si lo piden', async () => {
    let llamadas = 0
    const sinCupo = await ejecutarTanda([1, 2, 3], async () => { llamadas++; throw Object.assign(new Error('Se llegó al tope'), { estado: 429 }) }, { alAvanzar: () => {}, detener: () => false })
    expect([llamadas, sinCupo.motivo]).toEqual([1, 'Se llegó al tope'])
    const caidas = await ejecutarTanda([1, 2, 3, 4, 5], async () => { throw Object.assign(new Error('x'), { estado: 502 }) }, { alAvanzar: () => {}, detener: () => false })
    expect(caidas.hechas).toBe(3)
    let n = 0
    const parada = await ejecutarTanda([1, 2, 3], bien, { alAvanzar: () => {}, detener: () => n++ >= 1 })
    expect(parada).toMatchObject({ hechas: 1, motivo: 'Detenida por usted.' })
  })
})
