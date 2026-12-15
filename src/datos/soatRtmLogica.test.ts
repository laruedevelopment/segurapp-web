import { describe, expect, it } from 'vitest'
import { mensajeSoat } from './mensajeLogica'
import { cruzarSoat } from './soatLogica'
import { esRecordatorioVacio, esRecordatorioVencido, proximoVencimiento, soatDelMismoCiclo } from './soatRtmLogica'

const hoy = new Date(2026, 11, 2)

describe('lo próximo a vencer', () => {
  it('gana el que vence primero, aunque ya esté vencido', () => {
    expect(proximoVencimiento({ vence: '2027-01-08', dias: 37 }, { vence: '2026-12-20', dias: 18 })?.que).toBe('RTM')
    expect(proximoVencimiento({ vence: '2026-11-01', dias: -31 }, { vence: '2026-12-20', dias: 18 })?.que).toBe('SOAT')
  })
  it('sin dato de RTM manda el SOAT, y sin nada no hay próximo', () => {
    expect(proximoVencimiento({ vence: '2027-01-08', dias: 37 }, { vence: null, dias: null })?.que).toBe('SOAT')
    expect(proximoVencimiento({ vence: null, dias: null }, { vence: null, dias: null })).toBeNull()
  })
  it('en la lista, una RTM vencida pone el vehículo en vencidos sin cambiar el estado del SOAT', () => {
    const v = { id: 1, clienteId: 1, nombreCliente: 'C', tel: null, bien: 'ABC123', ramo: 'LIVIANOS', producto: 'AUTOS', nombreAseg: null, asesor: null, vence: '2027-06-01' }
    const [f] = cruzarSoat([v], [{ clienteId: 1, bien: 'ABC123', vence: '2027-08-01' }], hoy, [], new Map([['ABC123', '2026-11-20']]))
    expect([f.estado, f.estadoProximo, f.proximo?.que, f.rtmDias]).toEqual(['vigente', 'vencido', 'RTM', -12])
    const [sin] = cruzarSoat([v], [], hoy, [], new Map([['ABC123', '2027-08-01']]))
    expect([sin.estado, sin.estadoProximo]).toEqual(['sin', 'sin'])
  })
})

describe('mensaje con la técnico-mecánica', () => {
  const yo = { persona: 'ANA', empresa: 'La Agencia' }
  it('la menciona y dice si es lo primero que vence', () => {
    const m = mensajeSoat({ cliente: 'JUAN', placa: 'ABC123', vence: '2027-01-08', dias: 37, rtmVence: '2026-12-20', rtmDias: 18 }, yo, hoy)
    expect(m).toContain('la revisión técnico-mecánica vence el 20 de diciembre de 2026 (faltan 18 días). Es lo primero que se le vence.')
  })
  it('sin dato no habla de ella ni deja hueco', () => {
    const m = mensajeSoat({ cliente: 'JUAN', placa: 'ABC123', vence: '2027-01-08', dias: 37 }, yo, hoy)
    expect(m).not.toMatch(/técnico|\{|\n\n\n/)
  })
})

describe('recordatorios', () => {
  it('vacío es el que no tiene número ni prima', () => {
    const base = { nombre_ramo: 'SOAT', nombre_prod: 'REC SOAT', nro_poliza: null, prima_poliza: 0 }
    expect(esRecordatorioVacio(base)).toBe(true)
    expect(esRecordatorioVacio({ ...base, nro_poliza: '111' })).toBe(false)
    expect(esRecordatorioVacio({ ...base, nombre_ramo: 'HOGAR', nombre_prod: 'HOGAR' })).toBe(false)
  })
  it('un producto REC sin número ni prima también es recordatorio vacío; con número no', () => {
    const fa = { nombre_ramo: 'LIVIANOS', nombre_prod: 'REC FULL AMPARO', nro_poliza: null, prima_poliza: null }
    expect(esRecordatorioVacio(fa)).toBe(true)
    expect(esRecordatorioVacio({ ...fa, nro_poliza: '555', prima_poliza: 1000 })).toBe(false)
    expect(esRecordatorioVacio({ ...fa, nombre_prod: 'RECARGO' })).toBe(false)
  })
  it('recordatorio vencido: vacío y con la vigencia ya terminada', () => {
    const r = { nombre_ramo: 'RECORDATORIOS', nombre_prod: 'REC RTM', nro_poliza: null, prima_poliza: 0, ffin_poliza: '2025-03-01 00:00:00+00' }
    expect(esRecordatorioVencido(r, '2026-12-15')).toBe(true)
    expect(esRecordatorioVencido({ ...r, ffin_poliza: '2026-12-20' }, '2026-12-15')).toBe(false)
    expect(esRecordatorioVencido({ ...r, ffin_poliza: null }, '2026-12-15')).toBe(false)
    expect(esRecordatorioVencido({ ...r, nro_poliza: '123' }, '2026-12-15')).toBe(false)
  })
  it('avisa si ya hay uno del mismo ciclo, no en la renovación siguiente', () => {
    const hay = [{ id: 9, bien_asegurado: 'HHQ 184', nombre_cliente: 'N', ffin_poliza: '2026-11-23' }]
    expect(soatDelMismoCiclo(hay, ['HHQ184'], '2026-11-23', '2026-12-02')?.id).toBe(9)
    expect(soatDelMismoCiclo(hay, ['HHQ184'], '2027-11-23', '2026-12-02')).toBeUndefined()
    expect(soatDelMismoCiclo(hay, ['ABC123'], '2026-11-23', '2026-12-02')).toBeUndefined()
  })
})
