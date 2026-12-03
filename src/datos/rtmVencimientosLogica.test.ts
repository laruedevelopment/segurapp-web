import { describe, expect, it } from 'vitest'
import { mensajeRtm } from './mensajeLogica'
import { claveVencimiento, filasRtm, juntarPorFecha } from './rtmVencimientosLogica'
import { cruzarSoat } from './soatLogica'

const hoy = new Date(2026, 11, 2)
const v = (id: number, bien: string) => ({ id, clienteId: 1, nombreCliente: 'ANA', tel: '3001234567', bien, ramo: 'LIVIANOS', producto: 'AUTOS', nombreAseg: 'SURA', asesor: 'LUZ', vence: '2027-06-01' })
const vehiculos = cruzarSoat([v(1, 'ABC123'), v(2, 'KTL356'), v(3, 'DSR643')], [], hoy, [], new Map([['ABC123', '2027-01-07'], ['KTL356', '2027-08-01']]))

describe('técnico-mecánica en vencimientos', () => {
  const filas = filasRtm(vehiculos, '2026-11-02', '2027-01-16')
  it('solo las que vencen dentro del rango y se conocen', () => {
    expect(filas.map((f) => [f.bien, f.dias, f.nombreRamo, f.prima])).toEqual([['ABC123', 36, 'TÉCNICO-MECÁNICA', 0]])
  })
  it('no se confunde con la fila de la póliza y entra en orden de fecha', () => {
    const poliza = { ...filas[0], rtm: false, vence: '2027-01-10' }
    expect(juntarPorFecha([poliza], filas).map(claveVencimiento)).toEqual(['rtm-ABC123', '1'])
  })
  it('mensaje propio, sin hablar de seguro ni de SOAT', () => {
    const m = mensajeRtm({ cliente: 'ANA PEREZ', placa: 'ABC123', vence: '2027-01-07', dias: 36 }, { persona: 'LUZ', empresa: 'La Agencia' }, hoy)
    expect(m).toContain('la revisión técnico-mecánica de su vehículo de placa ABC123 vence el 7 de enero de 2027 (faltan 36 días).')
    expect(m).not.toMatch(/SOAT|seguro|\{/)
  })
})
