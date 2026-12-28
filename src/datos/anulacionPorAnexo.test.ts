import { describe, expect, it } from 'vitest'
import { filasQueAnula, type FilaAnulable } from './anulacionPorAnexo'

const f = (id: number, nro_poliza: string, prima_poliza: number, extra: Partial<FilaAnulable> = {}): FilaAnulable =>
  ({ id, nro_poliza, prima_poliza, aseg_id: 1, ffin_poliza: '2027-11-28', estado_poliza_id: 'C', ...extra })

describe('filasQueAnula', () => {
  const original = f(1, '101027115-0', 1477843)
  const anexo = f(2, '101027115-1', -1477843)
  const nueva = f(3, '96-48-101027606-0', 1604247)
  const anterior = f(4, '101027115-0', 900000, { ffin_poliza: '2026-11-28' })

  it('anula la original y el anexo que suman cero, no la póliza nueva ni la vigencia anterior', () => {
    expect(filasQueAnula(2, [original, anexo, nueva, anterior]).map((x) => x.id)).toEqual([1, 2])
  })
  it('no anula con devolución parcial, sin original, o si no es negativo', () => {
    expect(filasQueAnula(2, [original, f(2, '101027115-1', -200000)])).toEqual([])
    expect(filasQueAnula(2, [anexo])).toEqual([])
    expect(filasQueAnula(1, [original, anexo])).toEqual([])
    expect(filasQueAnula(2, [{ ...original, aseg_id: 9 }, anexo])).toEqual([])
  })
})
