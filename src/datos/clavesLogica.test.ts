import { describe, expect, it, test } from 'vitest'
import { errorClaveNueva, errorRecuperar, mensajeCambioClave } from './clavesLogica'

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

describe('errorRecuperar', () => {
  it('pide usuario, correo válido y contraseña nueva confirmada', () => {
    expect(errorRecuperar('', 'a@b.co', '12345678', '12345678')).toMatch(/usuario/)
    expect(errorRecuperar('ANA', 'sin-arroba', '12345678', '12345678')).toMatch(/correo/)
    expect(errorRecuperar('ANA', 'a@b.co', '1234', '1234')).toMatch(/al menos 8/)
    expect(errorRecuperar('ANA', 'a@b.co', '12345678', '87654321')).toMatch(/confirmación/)
    expect(errorRecuperar('ANA', ' a@b.co ', '12345678', '12345678')).toBeNull()
  })
})
