import { describe, expect, it } from 'vitest'
import { aseguradoraDelRunt, enlaceTel, esIndefinida, soatDeFicha, filtroRapido, lineasDe, mensajeEmergencia, separarVigentes, textoDeBusqueda, fechasPorRecordar, juntarAnexos } from './busquedaRapidaLogica'

describe('búsqueda rápida', () => {
  it('pide al menos 3 letras o dígitos', () => {
    expect(textoDeBusqueda(' ab ')).toBeNull()
    expect(textoDeBusqueda('  juan   perez ')).toBe('juan perez')
  })
  it('una placa se busca sin separadores; un nombre, palabra por palabra', () => {
    expect(filtroRapido('abc-123')).toContain('bien_asegurado.ilike."%ABC123%"')
    const n = filtroRapido('juan perez')
    expect(n).toContain('and(nombre_cliente.ilike."%j__n%",nombre_cliente.ilike."%p_r_z%")')
    expect(n).not.toContain('doc_cliente')
    expect(filtroRapido('1.098.795.455')).toContain('doc_cliente.ilike."%1098795455%"')
  })
  it('el nombre no distingue tildes', () => {
    expect(filtroRapido('maria gomez')).toContain('nombre_cliente.ilike."%m_r__%"')
  })
  it('un texto con coma o comillas no rompe el filtro', () => {
    expect(filtroRapido('perez, "juan"')).toContain('\\"j__n\\"')
  })
  it('relaciona el nombre del RUNT con el catálogo', () => {
    const c = ['SURA', 'SEGUROS DEL ESTADO', 'SOLIDARIA', 'AXA COLPATRIA', 'COLPATRIA', 'INDEFINIDA', 'BOLIVAR'].map((n) => ({ nombre_aseg: n, estado_aseg: n !== 'BOLIVAR' }))
    const de = (x: string | null) => aseguradoraDelRunt(x, c)?.nombre_aseg
    expect(de('SEGUROS GENERALES SURAMERICANA S.A.')).toBe('SURA')
    expect(de('Seguros del Estado S.A.')).toBe('SEGUROS DEL ESTADO')
    expect(de('ASEGURADORA SOLIDARIA DE COLOMBIA')).toBe('SOLIDARIA')
    expect(de('AXA COLPATRIA SEGUROS S.A.')).toBe('AXA COLPATRIA')
    expect(de('SEGUROS BOLIVAR S.A.')).toBeUndefined()
    expect(de('OTRA COMPAÑIA')).toBeUndefined()
    expect(de(null)).toBeUndefined()
  })
  it('toma el SOAT de la ficha, o de su detalle si las columnas vienen vacías', () => {
    expect(soatDeFicha({ soat_aseguradora: 'X', soat_numero: '1', soat_vence: '2027-01-01' })).toEqual({ aseguradora: 'X', numero: '1', vence: '2027-01-01' })
    expect(soatDeFicha({ soat_aseguradora: null, soat_numero: null, soat_vence: null, datos: { soat: [{ numero: '9', aseguradora: 'Y', vence: '2027-02-02' }] } })).toEqual({ aseguradora: 'Y', numero: '9', vence: '2027-02-02' })
    expect(soatDeFicha({ soat_aseguradora: null, soat_numero: null, soat_vence: null })).toBeNull()
    expect(soatDeFicha(undefined)).toBeNull()
    expect(esIndefinida('INDEFINIDA')).toBe(true)
    expect(esIndefinida(null)).toBe(true)
    expect(esIndefinida('SURA')).toBe(false)
  })
  it('separa vigentes de vencidas, las de más tarde primero', () => {
    const f = (id: number, ffin: string | null) => ({ id, cliente_id: 1, nombre_cliente: 'X', aseg_id: 1, ffin_poliza: ffin })
    const r = separarVigentes([f(1, '2026-01-01'), f(2, '2027-01-01'), f(3, '2026-12-11'), f(4, null)], '2026-12-11')
    expect(r.vigentes.map((x) => x.id)).toEqual([2, 3])
    expect(r.vencidas.map((x) => x.id)).toEqual([1, 4])
  })
  it('arma las líneas y el mensaje', () => {
    expect(lineasDe({ linea_emergencia_1: ' 123 ', linea_emergencia_2: '' })).toEqual({ numeros: ['123'], soat: false })
    expect(lineasDe(undefined)).toEqual({ numeros: [], soat: false })
    const a = { linea_emergencia_1: '123', linea_soat_1: '555' }
    expect(lineasDe(a, true)).toEqual({ numeros: ['555'], soat: true })
    expect(lineasDe(a, false).numeros).toEqual(['123'])
    expect(lineasDe({ linea_emergencia_1: '123' }, true)).toEqual({ numeros: ['123'], soat: false })
    expect(mensajeEmergencia('SURA', ['555'], 'ABC123', true)).toBe('Línea de asistencia del SOAT de SURA para el vehículo ABC123: 555')
    expect(mensajeEmergencia('SURA', ['#888', '018000'], 'ABC123')).toBe('Línea de asistencia de SURA para el vehículo ABC123: #888 o 018000')
    expect(mensajeEmergencia('SURA', ['#888'])).toBe('Línea de asistencia de SURA: #888')
    expect(mensajeEmergencia('SURA', [])).toBeNull()
    expect(enlaceTel('01 8000 51-8888')).toBe('tel:018000518888')
    expect(enlaceTel('#888')).toBe('tel:#888')
  })
})

describe('fechasPorRecordar', () => {
  const f = (id: number, prod: string, extra = {}) => ({ id, nombre_ramo: 'RECORDATORIOS', nombre_prod: prod, bien_asegurado: 'HWN599', ffin_poliza: '2027-10-24 00:00:00+00', ...extra })
  it('junta los repetidos y separa por asunto y fecha', () => {
    const r = fechasPorRecordar([f(1, 'REC SOAT'), f(2, 'REC SOAT'), f(3, 'REC RTM'), f(4, 'REC SOAT', { ffin_poliza: '2028-10-24' }), f(5, 'REC LICENCIA')])
    expect(r.map((x) => [x.id, x.que, x.veces])).toEqual([[1, 'SOAT', 2], [3, 'revisión técnico-mecánica', 1], [4, 'SOAT', 1], [5, 'licencia', 1]])
  })
})

describe('juntarAnexos', () => {
  const f = (id: number, nro: string | null, extra = {}) => ({ id, nro_poliza: nro, aseg_id: 1, ffin_poliza: '2027-04-15', cliente_id: 7, bien_asegurado: 'CWF212', estado_poliza_id: 'C', ...extra })
  const ids = (r: ReturnType<typeof juntarAnexos>) => r.map((g) => [g.poliza.id, ...g.anexos.map((a) => a.id)])
  it('une la póliza con su anexo, con la original de principal', () => {
    expect(ids(juntarAnexos([f(2, '300002918-1'), f(1, '300002918')]))).toEqual([[1, 2]])
  })
  it('no mezcla otra placa, otra vigencia, anuladas ni registros sin número', () => {
    const filas = [f(1, '300002918'), f(2, '300002918-1', { bien_asegurado: 'HWN599' }), f(3, '300002918-2', { ffin_poliza: '2028-04-15' }), f(4, '300002918-3', { estado_poliza_id: 'A' }), f(5, null), f(6, null)]
    expect(ids(juntarAnexos(filas))).toEqual([[1], [2], [3], [4], [5], [6]])
  })
})
