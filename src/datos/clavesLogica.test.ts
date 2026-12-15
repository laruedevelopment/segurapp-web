import { describe, expect, test } from 'vitest'
import { errorClaveNueva, mensajeCambioClave } from './clavesLogica'

describe('errorClaveNueva', () => {
  test('acepta una clave nueva válida', () => {
    expect(errorClaveNueva('vieja-123', 'nueva-4567', 'nueva-4567')).toBeNull()
  })
  test('pide la actual, el largo mínimo, que sea distinta y que se confirme', () => {
    expect(errorClaveNueva('', 'nueva-4567', 'nueva-4567')).toMatch(/actual/)
    expect(errorClaveNueva('x', 'corta', 'corta')).toMatch(/al menos 8/)
    expect(errorClaveNueva('x'.repeat(129), 'y'.repeat(129), 'y'.repeat(129))).toMatch(/128/)
    expect(errorClaveNueva('igual-1234', 'igual-1234', 'igual-1234')).toMatch(/distinta/)
    expect(errorClaveNueva('vieja-123', 'nueva-4567', 'nueva-4568')).toMatch(/confirmación/)
  })
})

test('cada resultado de la base tiene un mensaje', () => {
  for (const r of ['ok', 'incorrecta', 'bloqueado', 'corta', 'igual'] as const) expect(mensajeCambioClave(r).length).toBeGreaterThan(5)
})
