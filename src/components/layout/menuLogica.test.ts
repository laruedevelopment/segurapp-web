import { describe, expect, it } from 'vitest'
import { agruparMenu } from './menuLogica'

const op = (a: string, contador?: number, visible?: boolean) => ({ a, contador, visible })
const resumen = (e: ReturnType<typeof agruparMenu>) => e.map((x) => (x.tipo === 'opcion' ? x.opcion.a : `${x.clave}(${x.opciones.map((o) => o.a).join(',')})=${x.contador}`))

describe('menú agrupado', () => {
  it('pone el tablero arriba y agrupa lo demás sumando pendientes', () => {
    const r = agruparMenu([
      op('/'), op('/polizas/nueva'), op('/polizas'), op('/catalogos'), op('/comisiones'), op('/facturas'),
      op('/casos', 9), op('/polizas/eliminaciones', 13), op('/polizas/comisiones-revisar', 19), op('/mensajes'), op('/consumo'), op('/tablero'),
    ])
    expect(resumen(r)).toEqual([
      '/', '/tablero', '/polizas/nueva', '/polizas',
      'comisiones(/comisiones,/facturas,/polizas/comisiones-revisar)=19',
      'pendientes(/casos,/polizas/eliminaciones)=22',
      'ajustes(/catalogos,/mensajes,/consumo)=0',
    ])
  })
  it('con una sola opción no hace grupo, y lo oculto no aparece', () => {
    const r = agruparMenu([op('/'), op('/catalogos'), op('/mensajes', undefined, false), op('/casos', 2), op('/polizas/eliminaciones', 1, false)])
    expect(resumen(r)).toEqual(['/', '/casos', '/catalogos'])
  })
})
