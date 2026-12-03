import { describe, expect, it } from 'vitest'
import type { VehiculoRunt } from './runt'
import { avisoRunt, placasAlGuardar } from './runtAutomaticoLogica'

const hoy = new Date(2026, 11, 2)
const ficha = (c: Partial<VehiculoRunt>): VehiculoRunt => ({ placa: 'ABC123', encontrado: true, consultado_en: '2026-12-02', soat_vence: '2027-03-01', soat_aseguradora: 'SOLIDARIA', soat_numero: null, rtm_vence: null, datos: { vehiculo: { brand: 'BMW', line: '320i', model_year: 2008 } }, ...c })
const p = (ramo: string, bien: string, obs = '') => placasAlGuardar({ ramo, producto: ramo, bien, obs })

describe('placas que se consultan al guardar', () => {
  it('solo pólizas de vehículo, no SOAT ni otros ramos', () => {
    expect(p('LIVIANOS', 'ABC 123').placas).toEqual(['ABC123'])
    expect(p('SOAT', 'ABC123').placas).toEqual([])
    expect(p('HOGAR', 'APTO ABC123').placas).toEqual([])
  })
  it('en colectivas consulta máximo tres', () => {
    expect(p('PESADOS', 'COLECTIVA', 'KSW194 KTK168 KTL356 DSR643 ABC123')).toEqual({ placas: ['KSW194', 'KTK168', 'KTL356'], sobran: 2 })
  })
})

describe('aviso al guardar', () => {
  it('SOAT vigente conocido: no se consultó', () => {
    expect(avisoRunt('ABC123', { omitida: 'soat_vigente', soatVence: '2027-05-01' }, hoy)).toMatchObject({ tono: 'info', detalle: 'No se consultó el RUNT.' })
  })
  it('dice cuándo vence o desde cuándo está vencido, y el vehículo', () => {
    expect(avisoRunt('ABC123', { registro: ficha({}) }, hoy)).toEqual({ tono: 'success', texto: 'ABC123: SOAT vence el 01/03/2027 (SOLIDARIA).', detalle: 'BMW 320i 2008' })
    expect(avisoRunt('ABC123', { registro: ficha({ soat_vence: '2026-08-05' }) }, hoy)?.texto).toContain('vencido desde el 05/08/2026')
  })
  it('avisa prenda y no encontrado', () => {
    expect(avisoRunt('ABC123', { registro: ficha({ datos: { prendas: [{ acreedor: 'BANCO', fecha: null }] } }) }, hoy)?.detalle).toBe('Ojo: tiene prenda.')
    expect(avisoRunt('ABC123', { registro: ficha({ encontrado: false }) }, hoy)?.tono).toBe('warning')
  })
})
