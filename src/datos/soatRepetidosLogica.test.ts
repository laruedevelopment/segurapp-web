import { describe, expect, it } from 'vitest'
import { agruparSoatRepetidos, sobrantesSiSeDeja, type RegistroSoat } from './soatRepetidosLogica'

const r = (id: number, clienteId: number, bien = 'HHQ184', extra: Partial<RegistroSoat> = {}): RegistroSoat => ({
  id, clienteId, nombreCliente: `C${clienteId}`, nombreAseg: 'INDEFINIDA', asesor: null, producto: 'REC SOAT', nro: null, prima: 0, bien, obs: null, vence: '2026-11-23', creado: null, ...extra,
})
const vehiculos = [
  { clienteId: 1, bien: 'HHQ184', obs: null, vence: '2023-10-27' },
  { clienteId: 2, bien: 'HHQ184', obs: null, vence: '2026-10-27' },
]

describe('SOAT repetidos', () => {
  it('propone dejar el más nuevo del cliente actual del vehículo', () => {
    const [g] = agruparSoatRepetidos([r(27966, 1), r(29594, 2), r(33149, 2)], vehiculos)
    expect(g.registros[0].id).toBe(33149)
    expect(g.sobrantes.sort()).toEqual([27966, 29594])
    expect(g.mismoCliente).toBe(false)
  })
  it('un SOAT vendido se deja y nunca se propone eliminar', () => {
    const [g] = agruparSoatRepetidos([r(1, 2, 'HHQ184', { nro: '111', prima: 400000 }), r(2, 2), r(3, 2, 'HHQ184', { nro: '222' })], vehiculos)
    expect(g.registros.map((x) => x.id).slice(0, 2)).toEqual([3, 1])
    expect(g.sobrantes).toEqual([2])
    expect(sobrantesSiSeDeja(g, 2)).toEqual([])
  })
  it('no agrupa placas ni fechas distintas', () => {
    expect(agruparSoatRepetidos([r(1, 2), r(2, 2, 'PIP319'), r(3, 2, 'HHQ184', { vence: '2027-11-23' })], [])).toEqual([])
  })
})
