import { describe, expect, it } from 'vitest'
import { gestionDeFilas, noEncontrados, separarDescartados, type GestionRunt } from './runtGestionLogica'
import { cruzarSoat } from './soatLogica'

const filas = cruzarSoat(
  ['ABC123', 'KTL356', 'DSR643'].map((bien, i) => ({ id: i + 1, clienteId: 7, nombreCliente: 'C', tel: null, bien, ramo: 'LIVIANOS', producto: 'AUTOS', nombreAseg: null, asesor: null, vence: '2027-06-01' })),
  [],
  new Date(2026, 11, 2),
)
const g = (placa: string, cliente_id: number, descartado: boolean): GestionRunt => ({ placa, cliente_id, descartado, motivo: 'VENDIDO', nota: null, tipo_documento: null, documento: null, fecha: '2026-12-02' })

describe('gestión de vehículos en SOAT', () => {
  it('separa los descartados y respeta los restaurados', () => {
    const r = separarDescartados(filas, [g('ABC123', 7, true), g('KTL356', 7, false)])
    expect(r.descartadas.map((f) => f.placa)).toEqual(['ABC123'])
    expect(r.activas.map((f) => f.placa).sort()).toEqual(['DSR643', 'KTL356'])
  })
  it('lo descartado para otro cliente no aplica', () => {
    expect(separarDescartados(filas, [g('ABC123', 99, true)]).descartadas).toHaveLength(0)
    expect(gestionDeFilas([g('ABC123', 99, true)])(filas[0])).toBeUndefined()
  })
  it('lista los que el RUNT no encontró', () => {
    const fichas = new Map([['ABC123', { encontrado: false }], ['KTL356', { encontrado: true }]])
    expect(noEncontrados(filas, fichas).map((f) => f.placa)).toEqual(['ABC123'])
  })
})
