import { describe, expect, it } from 'vitest'
import { mensajeRtm, mensajeSeguro, mensajeSoat } from './mensajeLogica'
import { PLANTILLAS_ORIGINALES, rellenar, variablesDesconocidas } from './plantillasMensajeLogica'

const yo = { persona: 'JAVIER', empresa: 'La Agencia' }
const ahora = new Date(2026, 11, 2, 9)
const seguro = { cliente: 'ANA PEREZ', ramo: 'VIDA', producto: 'VIDA', aseguradora: null, nroPoliza: null, bien: null, vence: '2027-01-15', dias: 44 }

describe('plantillas', () => {
  it('las originales solo usan variables que existen', () => {
    for (const t of Object.values(PLANTILLAS_ORIGINALES)) expect(variablesDesconocidas(t)).toEqual([])
  })
  it('quita el renglón cuyo dato falta y no deja huecos', () => {
    const m = mensajeSeguro(seguro, yo, ahora)
    expect(m).not.toMatch(/Aseguradora|Póliza No|Bien asegurado|\{|\n\n\n/)
    expect(m).toContain('su seguro de vida vence')
  })
  it('sin nombre ni asesor queda bien escrito', () => {
    const m = mensajeSoat({ cliente: null, placa: 'ABC123', vence: '2027-01-08', dias: 37 }, { persona: null, empresa: 'La Agencia S.A.' }, ahora)
    expect(m.split('\n')[0]).toBe('Buenos días. Le saludamos de La Agencia S.A. Espero que se encuentre muy bien.')
  })
  it('usa el texto que haya escrito la agencia', () => {
    const propias = { ...PLANTILLAS_ORIGINALES, soat_vencido: 'Hola {nombre}: el SOAT de {placa} venció hace {dias} días... {asesor}' }
    expect(mensajeSoat({ cliente: 'ANA PEREZ', placa: 'ABC123', vence: '2026-11-29', dias: -3 }, yo, ahora, propias)).toBe('Hola Ana: el SOAT de ABC123 venció hace 3 días... Javier')
  })
  it('la técnico-mecánica usa su texto según esté vencida o no', () => {
    const d = { cliente: 'ANA PEREZ', placa: 'ABC123', vence: '2027-01-08', dias: 37 }
    expect(mensajeRtm(d, yo, ahora)).toContain('programar sin afanes')
    expect(mensajeRtm({ ...d, vence: '2026-11-29', dias: -3 }, yo, ahora)).toContain('hacerla pronto')
    const propias = { ...PLANTILLAS_ORIGINALES, rtm_por_vencer: '{nombre}: {placa}, {fecha}, {dias} días' }
    expect(mensajeRtm(d, yo, ahora, propias)).toBe('Ana: ABC123, 8 de enero de 2027, 37 días')
  })
  it('avisa de variables mal escritas y las deja a la vista', () => {
    expect(variablesDesconocidas('Hola {nombre} {plaka} {constructor}')).toEqual(['plaka', 'constructor'])
    expect(rellenar('{plaka}', {})).toBe('{plaka}')
  })
})
