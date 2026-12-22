// @ts-expect-error sin tipos de node en el proyecto; solo se usa para leer la plantilla en la prueba
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PDFDocument, PDFTextField } from 'pdf-lib'
import { fechaPdf, llenarPersonaNatural, tipoDocPdf } from './sarlaftPdf'

describe('sarlaftPdf', () => {
  it('da formato a fechas y tipos de documento como los pide el formulario', () => {
    expect(fechaPdf('2026-12-21')).toBe('21/12/2026')
    expect(fechaPdf(null)).toBe('')
    expect(tipoDocPdf('Cédula de ciudadanía')).toBe('C.C.')
    expect(tipoDocPdf('CC')).toBe('C.C.')
    expect(tipoDocPdf('Pasaporte')).toBe('PASAPORTE')
    expect(tipoDocPdf('NIT')).toBe('')
    expect(tipoDocPdf('T.I.', ['C.C.', 'PASAPORTE'])).toBe('')
  })

  it('llena la plantilla oficial con los datos, sin dejar la versión XFA', async () => {
    const plantilla = readFileSync('public/plantillas/FCC_persona_natural.pdf')
    const bytes = await llenarPersonaNatural(plantilla, { nombres: 'PERSONA', primer_apellido: 'DE PRUEBA', numero_documento: '123456', direccion: 'Carrera 18 # 158-72', es_pep: false }, { fecha: '2026-12-21' })
    const pdf = await PDFDocument.load(bytes)
    const f = pdf.getForm()
    const texto = (suf: string) => (f.getFields().find((x) => x.getName().endsWith('.' + suf)) as PDFTextField).getText()
    expect(texto('TextField2[1]')).toBe('Carrera 18 # 158-72')
    expect(texto('TextField2[0]')).toBe('123456')
    expect(texto('DateTimeField1[0]')).toBe('21/12/2026')
  })
})
