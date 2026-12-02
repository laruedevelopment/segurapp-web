import { describe, expect, it } from 'vitest'
import { admiteMensaje, celularWhatsapp, cuandoVence, esEmpresa, mensajeSeguro, mensajeSoat, nombrePropio, saludoDeHora } from './mensajeLogica'

const yo = { persona: 'JAVIER', empresa: 'Rueda Serrano Asesores de Seguros' }
const manana = new Date(2026, 11, 2, 9, 0)
const seguro = { cliente: 'ANDREA MILENA CASTRO', ramo: 'LIVIANOS', producto: 'AUTOMOVILES', aseguradora: 'SEGUROS DEL ESTADO', nroPoliza: '48-40-1', bien: 'HJK914', vence: '2027-01-15', dias: 44 }

describe('saludo según la hora', () => {
  it('días, tardes y noches', () => {
    expect(saludoDeHora(new Date(2026, 0, 1, 8)).saludo).toBe('Buenos días')
    expect(saludoDeHora(new Date(2026, 0, 1, 15)).saludo).toBe('Buenas tardes')
    expect(saludoDeHora(new Date(2026, 0, 1, 20)).saludo).toBe('Buenas noches')
  })
})

describe('nombres', () => {
  it('escribe nombres y aseguradoras sin gritar', () => {
    expect(nombrePropio('SEGUROS DEL ESTADO S.A.')).toBe('Seguros del Estado S.A.')
    expect(nombrePropio('HDI SEGUROS S.A')).toBe('HDI Seguros S.A')
  })
  it('distingue empresas de personas', () => {
    expect(esEmpresa('SISTEMAS ELECTRONICOS Y TELECOMUNICACIONES S.A.S. SISTELEC SAS')).toBe(true)
    expect(esEmpresa('CONSULTORIA Y MEDIO AMBIENTE S.A.')).toBe(true)
    expect(esEmpresa('CARLOS SAUL MARTINEZ NUÑEZ')).toBe(false)
    expect(esEmpresa('ROSA SALAZAR')).toBe(false)
  })
})

describe('cuándo vence', () => {
  it('habla claro en cada caso', () => {
    expect(cuandoVence('2027-01-08', 37)).toBe('vence el 8 de enero de 2027 (faltan 37 días)')
    expect(cuandoVence('2026-12-02', 0)).toBe('vence hoy, 2 de diciembre de 2026')
    expect(cuandoVence('2026-08-05', -119)).toBe('venció el 5 de agosto de 2026 (hace 119 días)')
  })
})

describe('mensaje de SOAT', () => {
  it('saluda por el nombre, dice la placa y la fecha', () => {
    const m = mensajeSoat({ cliente: 'CARLOS SAUL MARTINEZ', placa: 'KKV371', vence: '2027-01-08', dias: 37 }, yo, manana)
    expect(m).toContain('Buenos días, Carlos. Le saluda Javier, de Rueda Serrano Asesores de Seguros.')
    expect(m).toContain('el SOAT de su vehículo de placa KKV371 vence el 8 de enero de 2027 (faltan 37 días).')
    expect(m).toContain('¡Que tenga un excelente día!')
  })
  it('vencido: invita a ponerse al día sin dar por hecho que no lo renovó', () => {
    const m = mensajeSoat({ cliente: 'CARLOS', placa: 'KKV371', vence: '2026-08-05', dias: -119 }, yo, manana)
    expect(m).toContain('venció el 5 de agosto de 2026')
    expect(m).toContain('Si ya lo renovó')
  })
  it('sin fecha: pregunta, no afirma', () => {
    const m = mensajeSoat({ cliente: null, placa: 'KKV371', vence: null, dias: null }, yo, manana)
    expect(m).toContain('no tengo registrada la fecha')
    expect(m).not.toContain('venció')
  })
})

describe('mensaje de otros seguros', () => {
  it('vehículo: placa, aseguradora y número', () => {
    const m = mensajeSeguro(seguro, yo, manana)
    expect(m).toContain('el seguro de su vehículo de placa HJK914 vence el 15 de enero de 2027')
    expect(m).toContain('Aseguradora: Seguros del Estado\nPóliza No. 48-40-1')
    expect(m).not.toContain('Bien asegurado')
  })
  it('hogar y cumplimiento', () => {
    expect(mensajeSeguro({ ...seguro, ramo: 'HOGAR', producto: 'HOGAR', bien: 'CALLE 1 # 2-3' }, yo, manana)).toContain('su seguro de hogar vence')
    const c = mensajeSeguro({ ...seguro, ramo: 'CUMPLIMIENTO', producto: 'CUMPLIMIENTO', bien: 'CONTRATO 27', dias: -3, vence: '2026-11-29' }, yo, manana)
    expect(c).toContain('su póliza de cumplimiento venció')
    expect(c).toContain('Bien asegurado: CONTRATO 27')
    expect(c).toContain('Si ya hizo la renovación')
  })
  it('un SOAT dentro de los vencimientos usa el mensaje de SOAT', () => {
    expect(mensajeSeguro({ ...seguro, ramo: 'SOAT', producto: 'SOAT' }, yo, manana)).toContain('el SOAT de su vehículo de placa HJK914')
  })
  it('la técnico-mecánica no lleva mensaje', () => {
    expect(admiteMensaje('RECORDATORIOS', 'REVISION TECNICOMECANICA')).toBe(false)
    expect(admiteMensaje('RECORDATORIOS', 'SOAT')).toBe(true)
  })
})

describe('celular para WhatsApp', () => {
  it('toma el celular aunque haya un fijo antes', () => {
    expect(celularWhatsapp('6437181 / 320 848 5119')).toBe('573208485119')
    expect(celularWhatsapp('3208485119 -')).toBe('573208485119')
    expect(celularWhatsapp('6437181')).toBeNull()
    expect(celularWhatsapp(null)).toBeNull()
  })
})
