import * as XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { cruzarSoat } from '@/datos/soatLogica'
import { construirLibroSoat, ENCABEZADO_SOAT } from '@/paginas/reportes/excel'
import { aLineaSoat } from './soatLineas'

const filas = cruzarSoat(
  [{ id: 7, clienteId: 1, nombreCliente: 'ANA', tel: '3001234567', bien: 'ABC123', ramo: 'LIVIANOS', producto: 'AUTOS', nombreAseg: 'SURA', asesor: 'LUZ', vence: '2027-06-01' }],
  [],
  new Date(2026, 11, 2),
)

describe('Excel de SOAT', () => {
  it('lleva una fila por vehículo con teléfono y asesor', () => {
    const hoja = construirLibroSoat([aLineaSoat(filas[0], undefined)]).Sheets.SOAT
    const [encabezado, fila] = XLSX.utils.sheet_to_json<unknown[]>(hoja, { header: 1 })
    expect(encabezado).toEqual(ENCABEZADO_SOAT)
    // Sin SOAT registrado no hay fecha: la segunda celda queda vacía.
    expect([fila[0], fila[1] ?? null, ...fila.slice(2, 6)]).toEqual(['Sin SOAT registrado', null, 'ANA', 'ABC123', '3001234567', 7])
    expect(fila[10]).toBe('LUZ')
    expect(fila[16]).toBe('Sin consultar')
  })
  it('agrega los datos del RUNT cuando existen', () => {
    const l = aLineaSoat(filas[0], { placa: 'ABC123', encontrado: true, consultado_en: '2026-12-02T15:00:00Z', soat_vence: null, soat_aseguradora: 'SOLIDARIA', soat_numero: null, rtm_vence: null, datos: { vehiculo: { brand: 'BMW', model_year: 2008 } } })
    expect([l.soatAseguradora, l.marca, l.modelo, l.runt]).toEqual(['SOLIDARIA', 'BMW', '2008', 'Consultado el 02/12/2026'])
  })
})
