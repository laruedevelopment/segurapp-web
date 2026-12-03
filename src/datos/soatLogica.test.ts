import { describe, expect, it } from 'vitest'
import { contarPorEstado, cruzarSoat, esTodoRiesgo, estadoSoat, filtrarVehiculos, type VehiculoPoliza } from './soatLogica'

const v = (id: number, bien: string, vence = '2027-06-01', producto = 'TODO RIESGO'): VehiculoPoliza => ({
  id, clienteId: 1, nombreCliente: 'C', tel: null, bien, ramo: 'LIVIANOS', producto, nombreAseg: null, asesor: null, vence,
})
const hoy = new Date(2026, 10, 19)

describe('estadoSoat', () => {
  it('clasifica', () => {
    expect(estadoSoat(null)).toBe('sin')
    expect(estadoSoat(-1)).toBe('vencido')
    expect(estadoSoat(0)).toBe('porVencer')
    expect(estadoSoat(45)).toBe('porVencer')
    expect(estadoSoat(46)).toBe('vigente')
  })
})

describe('placas que solo tienen registrado el SOAT', () => {
  const soat = (id: number, bien: string, vence: string, obs = '') => ({ ...v(id, bien, vence, 'REC SOAT'), ramo: 'SOAT', obs })
  const registros = [soat(10, 'PIP319', '2026-11-11'), soat(11, 'IRQ698', '2026-11-12'), soat(12, 'ABC123', '2027-09-01')]
  const filas = cruzarSoat([v(1, 'ABC123')], registros, hoy, registros)
  it('salen en la lista con el estado de su SOAT', () => {
    expect(filas.map((f) => [f.placa, f.estado, !!f.vehiculo.soloSoat])).toEqual([
      ['PIP319', 'vencido', true],
      ['IRQ698', 'vencido', true],
      ['ABC123', 'vigente', false],
    ])
  })
  it('si la placa tiene póliza de vehículo, manda la póliza', () => {
    expect(filas.find((f) => f.placa === 'ABC123')?.vehiculo.id).toBe(1)
  })
  it('un SOAT de colectiva toma las placas de las observaciones', () => {
    const c = soat(20, 'COLECTIVA', '2026-12-10', 'KSW194 - KTK168')
    expect(cruzarSoat([], [c], hoy, [c]).map((f) => f.placa)).toEqual(['KSW194', 'KTK168'])
  })
})

describe('contarPorEstado', () => {
  it('cuenta cada estado y deja en cero los que no hay', () => {
    const filas = cruzarSoat([v(1, 'ABC123'), v(2, 'KTL356'), v(3, 'DSR643')], [{ clienteId: 1, bien: 'ABC123', vence: '2027-08-01' }], hoy)
    expect(contarPorEstado(filas)).toEqual({ sin: 2, vencido: 0, porVencer: 0, vigente: 1 })
  })
})

describe('filtrarVehiculos', () => {
  const filas = cruzarSoat([v(1, 'ABC123', '2027-06-01', 'LIVIANOS'), v(2, 'KTL356', '2027-06-01', 'LIVIANOS')], [], hoy)
  it('busca por placa', () => {
    expect(filtrarVehiculos(filas, ' ktl ', false).map((f) => f.placa)).toEqual(['KTL356'])
  })
  it('"solo todo riesgo" no vacía la lista si ningún producto lo dice', () => {
    expect(filtrarVehiculos(filas, '', true)).toHaveLength(2)
  })
  it('"solo todo riesgo" filtra cuando sí hay', () => {
    const mixtas = [...filas, ...cruzarSoat([v(3, 'DSR643')], [], hoy)]
    expect(filtrarVehiculos(mixtas, '', true).map((f) => f.placa)).toEqual(['DSR643'])
  })
})

describe('cruzarSoat', () => {
  it('cruza por placa y ordena lo urgente primero', () => {
    const filas = cruzarSoat(
      [v(1, 'MAZDA ABC123'), v(2, 'KTL356'), v(3, 'DSR643'), v(4, 'XYZ789')],
      [
        { clienteId: 1, bien: 'ABC123', vence: '2026-01-10' },
        { clienteId: 1, bien: 'ABC 123', vence: '2026-12-01' },
        { clienteId: 1, bien: 'KTL356', vence: '2026-03-01' },
        { clienteId: 1, bien: 'DSR643', vence: '2027-08-01' },
      ],
      hoy,
    )
    expect(filas.map((f) => [f.placa, f.estado])).toEqual([
      ['XYZ789', 'sin'],
      ['KTL356', 'vencido'],
      ['ABC123', 'porVencer'],
      ['DSR643', 'vigente'],
    ])
    expect(filas.find((f) => f.placa === 'ABC123')?.finSugerido).toBe('2027-12-01')
    expect(filas.find((f) => f.placa === 'KTL356')?.finSugerido).toBeNull()
  })
  it('una fila por placa y descarta lo que no tiene placa', () => {
    const filas = cruzarSoat([v(1, 'ABC123', '2026-12-01'), v(2, 'ABC123', '2027-12-01'), v(3, 'Sin placa')], [], hoy)
    expect(filas).toHaveLength(1)
    expect(filas[0].vehiculo.id).toBe(2)
  })
})

describe('esTodoRiesgo', () => {
  it('por producto', () => {
    expect(esTodoRiesgo({ producto: 'Todo Riesgo Livianos', ramo: 'LIVIANOS' })).toBe(true)
    expect(esTodoRiesgo({ producto: 'RCE', ramo: 'LIVIANOS' })).toBe(false)
  })
})

describe('cruzarSoat con pólizas colectivas', () => {
  it('cada placa de la póliza es una fila, con su propio SOAT', () => {
    const colectiva = v(1, 'FLOTA ABC123, KTL356 y DSR643', '2027-06-01')
    const filas = cruzarSoat(
      [colectiva],
      [
        { clienteId: 1, bien: 'ABC123', vence: '2027-08-01' },
        { clienteId: 1, bien: 'KTL356', vence: '2026-03-01' },
      ],
      hoy,
    )
    expect(filas.map((f) => [f.placa, f.estado])).toEqual([
      ['DSR643', 'sin'],
      ['KTL356', 'vencido'],
      ['ABC123', 'vigente'],
    ])
    expect(new Set(filas.map((f) => f.vehiculo.id))).toEqual(new Set([1]))
  })
})
