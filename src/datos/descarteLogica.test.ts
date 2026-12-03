import { describe, expect, it } from 'vitest'
import { aplicarDescartes, estaDescartado, placasDeDescarte, sePuedeDescartar } from './descarteLogica'
import type { GestionRunt } from './runtGestionLogica'
import type { Vencimiento } from './vencimientos'

const v = (c: Partial<Vencimiento>): Vencimiento => ({
  polizaId: 1, nroPoliza: null, clienteId: 7, nombreCliente: 'ANA', telCliente: null, correoCliente: null, nombreAseg: null, nombreAsesor: null,
  nombreRamo: 'SOAT', nombreProd: 'REC SOAT', bien: 'ABC123', anexos: 0, prima: 0, vence: '2026-12-10', dias: 7, estado: 'P', renovadaAuto: false, nota: null, proximoContacto: null, actualizado: null, ...c,
})
const g = (placa: string, cliente_id: number, descartado = true): GestionRunt => ({ placa, cliente_id, descartado, motivo: 'VENDIDO', nota: null, tipo_documento: null, documento: null, fecha: '2026-12-03' })

describe('descartar recordatorios', () => {
  it('se descartan recordatorios y técnico-mecánicas, no las pólizas vendidas', () => {
    expect(sePuedeDescartar(v({}))).toBe(true)
    expect(sePuedeDescartar(v({ nombreRamo: 'RECORDATORIOS', nombreProd: 'CITA', bien: 'LICENCIA' }))).toBe(true)
    expect(sePuedeDescartar(v({ rtm: true, nombreRamo: 'TÉCNICO-MECÁNICA' }))).toBe(true)
    expect(sePuedeDescartar(v({ nroPoliza: '123', prima: 500 }))).toBe(false)
    expect(sePuedeDescartar(v({ nombreRamo: 'HOGAR', nombreProd: 'HOGAR' }))).toBe(false)
  })
  it('la placa solo cuenta en SOAT y técnico-mecánica', () => {
    expect(placasDeDescarte(v({}))).toEqual(['ABC123'])
    expect(placasDeDescarte(v({ nombreRamo: 'RECORDATORIOS', nombreProd: 'CITA' }))).toEqual([])
  })
  it('una placa descartada deja su recordatorio como "No renueva"', () => {
    const [a, b, c] = aplicarDescartes([v({}), v({ clienteId: 8 }), v({ nroPoliza: '9', prima: 10 })], [g('ABC123', 7)])
    expect([a.estado, a.descartado]).toEqual(['N', true])
    expect(b.estado).toBe('P')
    expect(c.estado).toBe('P')
    expect(aplicarDescartes([v({})], [g('ABC123', 7, false)])[0].estado).toBe('P')
  })
  it('reconoce lo descartado por su motivo', () => {
    expect(estaDescartado(v({ estado: 'N', nota: 'Descartado: ya no aplica' }))).toBe(true)
    expect(estaDescartado(v({ estado: 'N', nota: 'se fue con otro' }))).toBe(false)
  })
})
