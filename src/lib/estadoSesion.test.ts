import { describe, expect, it } from 'vitest'
import { deserializar, serializar } from './estadoSesion'

describe('estado de la pantalla guardado', () => {
  it('conserva las fechas y los nulos', () => {
    const v = { texto: 'abc', rango: { desde: new Date(2026, 0, 5), hasta: null }, lista: ['A'] }
    const r = deserializar(serializar(v), { texto: '', rango: { desde: null as Date | null, hasta: null }, lista: [] as string[] })
    expect(r.rango.desde).toBeInstanceOf(Date)
    expect(r.rango.desde?.getTime()).toBe(new Date(2026, 0, 5).getTime())
    expect(r.rango.hasta).toBeNull()
    expect(r.lista).toEqual(['A'])
  })
  it('completa campos nuevos y tolera datos dañados', () => {
    expect(deserializar('{"a":2}', { a: 1, b: 3 })).toEqual({ a: 2, b: 3 })
    expect(deserializar('{no', 'x')).toBe('x')
    expect(deserializar(null, 5)).toBe(5)
    expect(deserializar('null', 'todas' as string | null)).toBeNull()
  })
})
