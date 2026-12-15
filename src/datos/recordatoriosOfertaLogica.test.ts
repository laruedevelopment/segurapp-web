import { describe, expect, it } from 'vitest'
import {
  conteoPorEstado,
  detalleEnInicio,
  diasPara,
  errorRecordatorio,
  fechaSugeridaDesdePoliza,
  filtrarRecordatorios,
  ordenarRecordatorios,
  situacion,
  textoPlazo,
  type RecordatorioOferta,
} from './recordatoriosOfertaLogica'

const r = (id: number, fecha: string, estado: 'P' | 'H' | 'D' = 'P', extra: Partial<RecordatorioOferta> = {}): RecordatorioOferta => ({
  id, cliente_id: 1, poliza_id: null, que_ofrecer: 'Todo riesgo', fecha, nota: null, estado, fcreado: '2026-12-01T00:00:00Z', nombre_cliente: 'ANA PÉREZ', ...extra,
})

describe('plazos', () => {
  it('cuenta los días entre hoy y la fecha', () => {
    expect(diasPara('2026-12-20', '2026-12-15')).toBe(5)
    expect(diasPara('2026-12-10', '2026-12-15')).toBe(-5)
    expect(diasPara('2027-12-15', '2026-12-15')).toBe(365)
  })
  it('dice si venció, es hoy o falta', () => {
    expect(situacion('2026-12-14', '2026-12-15')).toBe('vencido')
    expect(situacion('2026-12-15', '2026-12-15')).toBe('hoy')
    expect(situacion('2026-12-16', '2026-12-15')).toBe('proximo')
  })
  it('lo escribe en palabras', () => {
    expect(textoPlazo('2026-12-15', '2026-12-15')).toBe('Hoy')
    expect(textoPlazo('2026-12-16', '2026-12-15')).toBe('Mañana')
    expect(textoPlazo('2026-12-14', '2026-12-15')).toBe('Ayer')
    expect(textoPlazo('2026-12-25', '2026-12-15')).toBe('En 10 días')
    expect(textoPlazo('2026-12-05', '2026-12-15')).toBe('Hace 10 días')
    expect(textoPlazo('2027-12-15', '2026-12-15')).toBe('En 12 meses')
  })
})

describe('lista', () => {
  const lista = [r(1, '2027-03-01'), r(2, '2026-12-20'), r(3, '2026-11-01', 'H'), r(4, '2026-10-01', 'D', { nombre_cliente: 'Luis Gómez', nota: 'Prefiere llamada' })]
  it('ordena los pendientes por fecha y los cerrados al revés', () => {
    expect(ordenarRecordatorios(lista.filter((x) => x.estado === 'P'), 'P').map((x) => x.id)).toEqual([2, 1])
    expect(ordenarRecordatorios([r(5, '2026-01-01', 'H'), r(6, '2026-06-01', 'H')], 'H').map((x) => x.id)).toEqual([6, 5])
  })
  it('filtra por estado y por texto sin importar tildes', () => {
    expect(filtrarRecordatorios(lista, 'P', '').map((x) => x.id)).toEqual([1, 2])
    expect(filtrarRecordatorios(lista, 'D', 'gomez').map((x) => x.id)).toEqual([4])
    expect(filtrarRecordatorios(lista, 'D', 'LLAMADA').map((x) => x.id)).toEqual([4])
    expect(filtrarRecordatorios(lista, 'P', 'perez').map((x) => x.id)).toEqual([1, 2])
  })
  it('cuenta por estado', () => {
    expect(conteoPorEstado(lista)).toEqual({ P: 2, H: 1, D: 1 })
  })
})

describe('errorRecordatorio', () => {
  it('pide cliente, qué ofrecer y fecha', () => {
    const f = new Date(2027, 0, 1)
    expect(errorRecordatorio(null, 'Todo riesgo', f)).toMatch(/cliente/)
    expect(errorRecordatorio(1, '  ', f)).toMatch(/qué/)
    expect(errorRecordatorio(1, 'x'.repeat(121), f)).toMatch(/120/)
    expect(errorRecordatorio(1, 'Todo riesgo', null)).toMatch(/fecha/)
    expect(errorRecordatorio(1, 'Todo riesgo', f)).toBeNull()
  })
})

describe('detalleEnInicio', () => {
  it('explica cuántos hay y cuántos urgen', () => {
    expect(detalleEnInicio(0, 0)).toBe('Ofrecer seguros más adelante')
    expect(detalleEnInicio(1, 0)).toBe('1 pendiente, ninguno para hoy')
    expect(detalleEnInicio(5, 0)).toBe('5 pendientes, ninguno para hoy')
    expect(detalleEnInicio(5, 1)).toBe('1 para hoy o atrasado · 5 en total')
    expect(detalleEnInicio(5, 3)).toBe('3 para hoy o atrasados · 5 en total')
  })
})

describe('fechaSugeridaDesdePoliza', () => {
  const hoyD = new Date(2026, 11, 15)
  it('propone 30 días antes de que venza', () => {
    expect(fechaSugeridaDesdePoliza(new Date(2027, 2, 1), hoyD)).toEqual(new Date(2027, 0, 30))
  })
  it('si ya falta menos de 30 días, o ya venció, o no hay fecha, propone mañana', () => {
    expect(fechaSugeridaDesdePoliza(new Date(2026, 11, 30), hoyD)).toEqual(new Date(2026, 11, 16))
    expect(fechaSugeridaDesdePoliza(new Date(2025, 0, 1), hoyD)).toEqual(new Date(2026, 11, 16))
    expect(fechaSugeridaDesdePoliza(null, hoyD)).toEqual(new Date(2026, 11, 16))
  })
})
