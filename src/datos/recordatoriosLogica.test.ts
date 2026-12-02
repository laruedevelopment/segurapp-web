import { describe, expect, it } from 'vitest'
import { claveRepetido, quitarRepetidos, type FilaRecordatorio } from './recordatoriosLogica'

const f = (o: Partial<FilaRecordatorio> & { id: number }): FilaRecordatorio => ({ clienteId: 1, ramo: 'SOAT', producto: 'REC SOAT', bien: 'ABC123', vence: '2027-01-14', ...o })

describe('SOAT y recordatorios repetidos', () => {
  it('une el mismo SOAT (misma placa y vencimiento), aunque esté escrito distinto o en otro cliente', () => {
    const filas = [f({ id: 1 }), f({ id: 2, bien: 'abc 123' }), f({ id: 3, clienteId: 9, bien: 'PLACA ABC-123', ramo: 'RECORDATORIOS' }), f({ id: 4, bien: 'XYZ987' })]
    const r = quitarRepetidos(filas, (x) => x, () => 0)
    expect(r.map((x) => [x.fila.id, x.repetidas])).toEqual([[1, 2], [4, 0]])
  })
  it('se queda con la fila de mayor peso', () => {
    const r = quitarRepetidos([f({ id: 1 }), f({ id: 2 })], (x) => x, (x) => x.id)
    expect(r[0].fila.id).toBe(2)
  })
  it('no une fechas distintas, otros ramos ni filas sin con qué comparar', () => {
    expect(quitarRepetidos([f({ id: 1 }), f({ id: 2, vence: '2028-01-14' })], (x) => x, () => 0)).toHaveLength(2)
    expect(claveRepetido(f({ id: 1, ramo: 'LIVIANOS', producto: 'AUTOMOVILES' }))).toBeNull()
    expect(claveRepetido(f({ id: 1, ramo: 'RECORDATORIOS', producto: 'OTRO', bien: null }))).toBeNull()
    // Dos recordatorios iguales de clientes distintos (sin placa) no se unen.
    expect(claveRepetido(f({ id: 1, ramo: 'RECORDATORIOS', producto: 'LICENCIA', bien: 'CASA' }))).not.toBe(claveRepetido(f({ id: 2, clienteId: 2, ramo: 'RECORDATORIOS', producto: 'LICENCIA', bien: 'CASA' })))
  })
})
