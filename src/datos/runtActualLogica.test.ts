import { describe, expect, test } from 'vitest'
import { avisoReutilizado, haceCuanto } from './runtActualLogica'

const ahora = new Date('2026-12-15T12:00:00Z')

describe('haceCuanto', () => {
  test('minutos, horas y días', () => {
    expect(haceCuanto('2026-12-15T11:59:50Z', ahora)).toBe('hace un momento')
    expect(haceCuanto('2026-12-15T11:59:00Z', ahora)).toBe('hace 1 minuto')
    expect(haceCuanto('2026-12-15T11:55:00Z', ahora)).toBe('hace 5 minutos')
    expect(haceCuanto('2026-12-15T10:00:00Z', ahora)).toBe('hace 2 horas')
    expect(haceCuanto('2026-12-10T12:00:00Z', ahora)).toBe('hace 5 días')
  })
  test('el aviso dice que no se gastó cupo', () => {
    expect(avisoReutilizado('2026-12-15T11:55:00Z', ahora)).toMatch(/hace 5 minutos.*no se gastó cupo/)
  })
})
