import { describe, expect, it } from 'vitest'
import { avisosSarlaft, datosParaGuardar, documentosDe, enlaceValido, estadoSarlaft, nombreDe, porPersona, type ResumenSarlaft } from './sarlaftLogica'

const fila = (id: number, doc: string, fecha: string, anulado = false): ResumenSarlaft => ({ id, doc_norm: doc, tipo_documento: 'CC', nombre: 'X', fecha_diligenciamiento: fecha, aseguradora: null, enlace: null, anulado })

describe('SARLAFT', () => {
  it('al día menos de un año, por actualizar hasta tres, luego vencido', () => {
    expect(estadoSarlaft('2026-04-20', '2027-04-19')).toBe('vigente')
    expect(estadoSarlaft('2026-04-20', '2027-04-20')).toBe('porActualizar')
    expect(estadoSarlaft('2026-04-20', '2029-04-19')).toBe('porActualizar')
    expect(estadoSarlaft('2026-04-20', '2029-04-20')).toBe('vencido')
    expect(estadoSarlaft('2024-02-29', '2025-02-28')).toBe('porActualizar')
  })
  it('cuenta el último sin anular de cada persona', () => {
    const r = porPersona([fila(1, 'A', '2024-01-01'), fila(2, 'A', '2026-01-01'), fila(3, 'A', '2026-06-01', true), fila(4, 'B', '2025-01-01')])
    expect(r.map((f) => f.id)).toEqual([4, 2])
  })
  it('avisa lo que falta o no cuadra', () => {
    expect(avisosSarlaft({ ocupacion: 'X', ingresos_mensuales: 1, egresos_mensuales: 0, direccion: 'CL 1', ciiu: '6201', activos: 5, pasivos: 2, patrimonio: 3 })).toEqual([])
    const a = avisosSarlaft({ firmado: false, ciiu: '6', activos: 5, pasivos: 2 }).join(' ')
    expect(a).toMatch(/firmado/)
    expect(a).toMatch(/los ingresos mensuales/)
    expect(a).toMatch(/CIIU "6"/)
    expect(a).toMatch(/patrimonio está sin llenar/)
  })
  it('guarda solo los campos del formulario con dato', () => {
    expect(datosParaGuardar({ es_sarlaft: true, nombres: 'ANA', cargo: '', es_pep: false })).toEqual({ nombres: 'ANA', es_pep: false })
    expect(nombreDe({ nombres: 'ana maría', primer_apellido: 'ruiz', segundo_apellido: null })).toBe('ANA MARÍA RUIZ')
  })
  it('guarda los cuadros sin filas vacías y avisa si falta el detalle', () => {
    expect(datosParaGuardar({ productos_extranjero: [{ entidad: 'BANCO' }, { entidad: ' ' }], personas_pep: [] })).toEqual({ productos_extranjero: [{ entidad: 'BANCO' }] })
    const a = avisosSarlaft({ operaciones_internacionales: true, es_pep: true }).join(' ')
    expect(a).toMatch(/operaciones internacionales/)
    expect(a).toMatch(/falta el anexo/)
  })
  it('solo acepta enlaces https', () => {
    expect(enlaceValido('')).toBe(true)
    expect(enlaceValido('https://drive.google.com/file/d/1/view')).toBe(true)
    expect(enlaceValido('javascript:alert(1)')).toBe(false)
    expect(enlaceValido('drive.google.com/x')).toBe(false)
  })
})

describe('persona jurídica', () => {
  const empresa = { tipo_persona: 'juridica', tipo_documento: 'NIT', razon_social: 'Empresa de prueba', numero_documento: '900123456', digito_verificacion: '7' }

  it('toma el nombre de la razón social y guarda solo sus campos', () => {
    expect(nombreDe(empresa)).toBe('EMPRESA DE PRUEBA')
    expect(datosParaGuardar({ ...empresa, nombres: 'ANA', accionistas: [{ nombre: 'X' }, { nombre: '' }] })).toEqual({ ...empresa, accionistas: [{ nombre: 'X' }] })
  })

  it('avisa lo que falta de la empresa y busca el cliente con y sin dígito de verificación', () => {
    const a = avisosSarlaft(empresa).join(' ')
    expect(a).toContain('representante legal')
    expect(a).toContain('accionistas')
    expect(a).not.toContain('ocupación')
    expect(documentosDe('900123456', empresa)).toEqual(['900123456', '9001234567'])
    expect(documentosDe('123', {})).toEqual(['123'])
  })
})
