import { describe, expect, it } from 'vitest'
import type { Vencimiento } from '@/datos/vencimientos'
import { ENCABEZADO_VENCIMIENTOS, construirLibroLineas } from '@/paginas/reportes/excel'
import { aLineaVencimiento } from './vencimientosLineas'

const v = { polizaId: 7, nroPoliza: '1-2', nombreCliente: 'ANA', nombreAseg: 'SURA', nombreRamo: 'HOGAR', nombreProd: 'HOGAR PLUS', nombreAsesor: 'LUIS', bien: 'CASA', prima: 1000, valor: 1190, vence: '2026-12-12', dias: 10 } as Vencimiento

describe('Excel desde la pantalla de vencimientos', () => {
  it('lleva las mismas columnas que el del tablero', () => {
    const ws = construirLibroLineas([aLineaVencimiento(v)]).Sheets['Vencimientos']
    expect(Object.keys(ws).filter((k) => /^[A-Z]1$/.test(k)).map((k) => ws[k].v)).toEqual(ENCABEZADO_VENCIMIENTOS)
    expect(ws['A2'].v).toBe('En 10 días')
    expect(ws['E2'].v).toBe(7)
    expect(ws['K2'].v).toBe(1190)
    expect(ws['M1']).toBeUndefined()
  })
})
