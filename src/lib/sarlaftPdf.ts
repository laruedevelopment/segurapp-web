import { PDFDocument, PDFName, type PDFField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFTextField } from 'pdf-lib'
import type { DatosSarlaft, FilaSarlaft } from '@/datos/sarlaftLogica'

/**
 * Llena el formulario oficial de conocimiento del cliente (persona natural, sector asegurador, versión 3.2025)
 * con los datos guardados. La plantilla es el PDF en blanco de Fasecolda; no contiene datos de nadie.
 */

export interface OpcionesPdf {
  clase?: 'tomador' | 'asegurado' | 'beneficiario' | 'afianzado' | 'proveedor' | 'intermediario'
  tipoSolicitud?: 'Vinculación' | 'Actualización' | 'Renovación'
  ciudad?: string
  sucursal?: string
  /** Fecha del formulario, AAAA-MM-DD. */
  fecha?: string
}

const CLASES = { tomador: 1, asegurado: 2, beneficiario: 3, afianzado: 4, proveedor: 5, intermediario: 0 } as const

export function fechaPdf(iso: unknown): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso ?? '')
}

function dinero(v: unknown): string {
  return typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('es-CO', { maximumFractionDigits: 0 }) : ''
}

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim()

/** C.C., C.E., NUIP, T.I. o PASAPORTE, como los pide el formulario. */
export function tipoDocPdf(v: unknown, permitidos = ['C.C.', 'C.E.', 'NUIP', 'T.I.', 'PASAPORTE']): string {
  const t = sinTildes(String(v ?? ''))
  if (!t) return ''
  const m =
    t === 'CC' || t.startsWith('CEDULA DE CIUDADANIA') || t === 'CEDULA' ? 'C.C.'
    : t === 'CE' || t.startsWith('CEDULA DE EXTRANJERIA') ? 'C.E.'
    : t === 'TI' || t.startsWith('TARJETA DE IDENTIDAD') ? 'T.I.'
    : t.startsWith('PASAPORTE') || t === 'PA' || t === 'PP' ? 'PASAPORTE'
    : t === 'NUIP' ? 'NUIP'
    : ''
  return permitidos.includes(m) ? m : ''
}

const SINO = (v: unknown): boolean | null => (v === true || v === false ? v : null)

/** Abre la plantilla y devuelve cómo escribir en sus campos. */
async function abrir(plantilla: ArrayBuffer | Uint8Array) {
  const pdf = await PDFDocument.load(plantilla)
  const form = pdf.getForm()
  // El formulario trae además una versión XFA que los visores usarían en lugar de lo escrito aquí.
  form.acroForm.dict.delete(PDFName.of('XFA'))
  const campos = form.getFields()
  const buscar = (sufijo: string): PDFField | undefined => campos.find((f) => f.getName() === sufijo || f.getName().endsWith('.' + sufijo))

  const s = (v: unknown) => (v == null ? '' : String(v))
  const texto = (sufijo: string, valor: unknown) => {
    const f = buscar(sufijo)
    const v = s(valor).trim()
    if (!f || !v) return
    if (f instanceof PDFTextField) f.setText(v)
    else if (f instanceof PDFDropdown) lista(f, v)
  }
  const lista = (f: PDFDropdown, v: string) => {
    const hay = f.getOptions().find((x) => sinTildes(x) === sinTildes(v))
    if (hay) f.select(hay)
    else {
      f.addOptions([v])
      f.select(v)
    }
  }
  const sino = (sufijo: string, valor: unknown, siEs = '1', noEs = '2') => {
    const f = buscar(sufijo)
    const b = SINO(valor)
    if (f instanceof PDFRadioGroup && b !== null) f.select(b ? siEs : noEs)
  }
  const sinoLista = (sufijo: string, valor: unknown) => {
    const f = buscar(sufijo)
    const b = SINO(valor)
    if (f instanceof PDFDropdown && b !== null) f.select(b ? 'SI' : 'NO')
  }

  return { pdf, buscar, s, texto, sino, sinoLista }
}

export async function llenarPersonaNatural(plantilla: ArrayBuffer | Uint8Array, d: DatosSarlaft, o: OpcionesPdf = {}): Promise<Uint8Array> {
  const { pdf, buscar, s, texto, sino, sinoLista } = await abrir(plantilla)

  // 1. Formulario y clase de vinculación
  texto('DateTimeField1[0]', fechaPdf(o.fecha ?? d.fecha_diligenciamiento))
  texto('#subform[1].TextField1[1]', o.ciudad)
  texto('#subform[1].TextField1[2]', o.sucursal)
  texto('#subform[1].TextField1[0]', o.tipoSolicitud ?? 'Vinculación')
  const marca = buscar(`#subform[1].#field[${CLASES[o.clase ?? 'tomador']}]`)
  if (marca instanceof PDFCheckBox) marca.check()

  // 2. Información básica
  texto('TextField1[4]', d.primer_apellido)
  texto('TextField1[3]', d.segundo_apellido)
  texto('TextField1[5]', d.nombres)
  texto('Independiente[0]', tipoDocPdf(d.tipo_documento))
  texto('TextField2[0]', d.numero_documento)
  texto('DateTimeField2[0]', fechaPdf(d.fecha_expedicion))
  texto('TextField2[16]', d.lugar_expedicion)
  texto('DateTimeField2[1]', fechaPdf(d.fecha_nacimiento))
  texto('TextField3[0]', d.nacionalidad)
  texto('TextField3[1]', d.correo_facturacion)
  texto('TextField2[2]', d.correo)
  texto('TextField2[5]', d.lugar_nacimiento)
  texto('TextField2[3]', d.telefono)
  texto('TextField2[4]', d.celular)
  texto('TextField2[1]', d.direccion)
  texto('TextField2[12]', d.ciudad)
  texto('TextField2[13]', d.departamento)
  texto('Independiente[1]', d.tipo_actividad)
  texto('TextField2[6]', d.ciiu)
  texto('TextField2[7]', d.sector)
  texto('TextField1[14]', d.ocupacion)
  texto('TextField1[13]', d.cargo)
  texto('TextField2[8]', d.empresa)
  texto('TextField2[10]', d.direccion_oficina)
  texto('TextField2[11]', d.ciudad_oficina)
  texto('TextField2[14]', d.departamento_oficina)
  texto('TextField2[9]', d.telefono_oficina)
  texto('HOGAR[0]', d.productos_servicios)

  // Información financiera
  texto('TextField1[8]', dinero(d.activos))
  texto('TextField1[9]', dinero(d.ingresos_mensuales))
  texto('TextField1[10]', dinero(d.pasivos))
  texto('TextField1[6]', dinero(d.otros_ingresos))
  texto('TextField1[11]', dinero(d.patrimonio))
  texto('TextField1[7]', dinero(d.egresos_mensuales))
  texto('TextField1[12]', d.concepto_otros_ingresos)

  // Preguntas de sí o no
  sino('ListaBotonesRadio[1]', d.es_pep)
  sino('ListaBotonesRadio[3]', d.vinculo_pep)
  sino('ListaBotonesRadio[2]', d.recursos_publicos)
  sino('ListaBotonesRadio[0]', d.operaciones_internacionales)
  texto('Cell1[4]', d.tipos_operaciones)
  sino('ListaBotonesRadio[5]', d.obligaciones_otros_paises)
  texto('Cell1[11]', d.detalle_obligaciones_otros_paises)
  sino('ListaBotonesRadio[4]', d.responsable_rut)
  texto('Cell1[9]', d.responsabilidad_rut)
  texto('Cell1[8]', d.correo_dian)

  // 2.2 Origen de fondos
  texto('Cell1[12]', d.origen_fondos)

  // 3. Asegurados o beneficiarios distintos del tomador (4 filas)
  const filas = (Array.isArray(d.asegurados_beneficiarios) ? d.asegurados_beneficiarios : []) as FilaSarlaft[]
  filas.slice(0, 4).forEach((f, i) => {
    const fila = `Fila1[${i}]`
    texto(i === 0 ? `${fila}.Celda2[0]` : `${fila}.#field[0]`, f.nombre)
    texto(`${fila}.#field[1]`, tipoDocPdf(f.tipo_documento, ['C.C.', 'C.E.', 'NUIP', 'PASAPORTE']))
    texto(i === 0 ? `${fila}.Celda4[0]` : `${fila}.#field[2]`, f.numero_documento)
    const pep = /^(s[ií]|true)$/i.test(s(f.pep).trim()) ? true : /^(no|false)$/i.test(s(f.pep).trim()) ? false : null
    sinoLista(`${fila}.#field[3]`, pep)
    const ot = /^(s[ií]|true)$/i.test(s(f.obligaciones_otros_paises).trim()) ? true : /^(no|false)$/i.test(s(f.obligaciones_otros_paises).trim()) ? false : null
    sinoLista(`${fila}.#field[4]`, ot)
  })

  return pdf.save({ updateFieldAppearances: true })
}

const siNoTexto = (v: unknown): boolean | null => (/^(s[ií]|true)$/i.test(String(v ?? '').trim()) ? true : /^(no|false)$/i.test(String(v ?? '').trim()) ? false : null)

export async function llenarPersonaJuridica(plantilla: ArrayBuffer | Uint8Array, d: DatosSarlaft, o: OpcionesPdf = {}): Promise<Uint8Array> {
  const { pdf, buscar, texto, sino, sinoLista } = await abrir(plantilla)
  const tabla = (c: string) => (Array.isArray(d[c]) ? d[c] : []) as FilaSarlaft[]

  // 1. Formulario y clase de vinculación
  texto('DateTimeField1[0]', fechaPdf(o.fecha ?? d.fecha_diligenciamiento))
  texto('#subform[1].TextField1[2]', o.ciudad ?? d.ciudad_diligenciamiento)
  texto('#subform[1].TextField1[3]', o.sucursal ?? d.sucursal)
  texto('#subform[1].TextField1[1]', o.tipoSolicitud ?? 'Vinculación')
  texto('#subform[1].TextField1[0]', d.residencia_fiscal)
  // En este formulario las casillas van del 3 (intermediario) al 8 (proveedor).
  const marca = buscar(`#subform[1].#field[${CLASES[o.clase ?? 'tomador'] + 3}]`)
  if (marca instanceof PDFCheckBox) marca.check()

  // 2. La empresa
  texto('TextField1[4]', d.razon_social)
  texto('Independiente[1]', 'NIT')
  texto('TextField1[5]', d.numero_documento)
  texto('TextField1[6]', d.digito_verificacion)
  texto('TextField1[7]', d.direccion)
  texto('Independiente[0]', d.tipo_empresa)
  texto('TextField2[4]', d.actividad_principal)
  texto('TextField2[5]', d.ciiu)
  texto('TextField2[3]', d.sector)
  texto('TextField2[6]', d.departamento)
  texto('TextField2[0]', d.ciudad)
  texto('TextField2[1]', d.telefono)
  texto('TextField2[2]', d.correo)

  sino('ListaBotonesRadio[4]', d.recursos_publicos)
  sino('ListaBotonesRadio[1]', d.es_pep)
  sino('ListaBotonesRadio[3]', d.vinculo_pep)
  sino('ListaBotonesRadio[0]', d.obligaciones_otros_paises)
  texto('Cell1[2]', d.detalle_obligaciones_otros_paises)
  sino('ListaBotonesRadio[2]', d.responsable_rut)
  texto('Cell1[6]', d.responsabilidad_rut)
  texto('Cell1[7]', d.correo_dian)

  texto('TextField1[10]', dinero(d.activos))
  texto('TextField1[11]', dinero(d.ingresos_mensuales))
  texto('TextField1[12]', dinero(d.pasivos))
  texto('TextField1[8]', dinero(d.otros_ingresos))
  texto('TextField1[13]', dinero(d.patrimonio))
  texto('TextField1[9]', dinero(d.egresos_mensuales))
  texto('TextField1[14]', d.concepto_otros_ingresos)
  texto('Cell1[10]', d.origen_fondos)
  sino('ListaBotonesRadio[5]', d.operaciones_internacionales)
  texto('TextField1[15]', d.tipos_operaciones)

  // 2.1 Representante legal
  texto('TextField1[17]', d.rep_primer_apellido)
  texto('TextField1[16]', d.rep_segundo_apellido)
  texto('TextField1[18]', d.rep_nombres)
  texto('Independiente[3]', tipoDocPdf(d.rep_tipo_documento))
  texto('TextField2[7]', d.rep_numero_documento)
  texto('DateTimeField2[0]', fechaPdf(d.rep_fecha_expedicion))
  texto('TextField2[8]', d.rep_lugar_expedicion)
  texto('DateTimeField2[1]', fechaPdf(d.rep_fecha_nacimiento))
  texto('TextField2[9]', d.rep_lugar_nacimiento)
  texto('TextField3[0]', d.rep_nacionalidad)
  texto('TextField3[1]', d.rep_nacionalidad2)
  texto('TextField2[11]', d.rep_correo)
  texto('TextField2[10]', d.rep_direccion)
  texto('TextField2[13]', d.rep_ciudad)
  texto('TextField2[14]', d.rep_departamento)
  texto('TextField2[15]', d.rep_pais)
  texto('TextField2[12]', d.rep_telefono)

  const tipo = (v: unknown) => tipoDocPdf(v).replace(/^(C\.C|C\.E|T\.I)\.$/, '$1') || (/^nit$/i.test(String(v ?? '').trim()) ? 'NIT' : '')

  // 2.2 Accionistas (8 filas; la última tiene otros nombres de campo)
  const filasAcc = ['Fila1[0]', 'Fila2[0]', 'Fila3[0]', 'Fila4[0]', 'Fila4[1]', 'Fila4[2]', 'Fila4[3]', 'Fila4[4]']
  tabla('accionistas').slice(0, 8).forEach((f, i) => {
    const base = `Tabla2[0].${filasAcc[i]}`
    const ultima = i === 7
    texto(`${base}.Celda1[0]`, tipo(f.tipo_documento))
    texto(`${base}.${ultima ? '#field[1]' : 'Celda2[0]'}`, f.numero_documento)
    texto(`${base}.${ultima ? '#field[2]' : 'Celda3[0]'}`, f.nombre)
    texto(`${base}.#field[3]`, f.participacion)
    sinoLista(`${base}.Celda6[0]`, siNoTexto(f.beneficiario_final))
    sinoLista(`${base}.${ultima ? '#field[5]' : 'Celda6[1]'}`, siNoTexto(f.cotiza_en_bolsa))
    sinoLista(`${base}.${ultima ? '#field[6]' : 'Celda6[2]'}`, siNoTexto(f.pep))
  })

  // 2.3 Junta directiva (5 filas)
  const filasJunta = ['Fila1[0]', 'Fila3[0]', 'Fila4[0]', 'Fila4[1]', 'Fila4[2]']
  tabla('junta_directiva').slice(0, 5).forEach((f, i) => {
    const base = `Tabla2[1].${filasJunta[i]}`
    const otra = i >= 3
    texto(`${base}.Celda1[0]`, tipo(f.tipo_documento))
    texto(`${base}.${otra ? '#field[1]' : 'Celda2[0]'}`, f.numero_documento)
    texto(`${base}.${otra ? '#field[2]' : 'Celda3[0]'}`, f.nombre)
    sinoLista(`${base}.${otra ? '#field[3]' : 'Celda6[0]'}`, siNoTexto(f.pep))
  })

  // 3. Asegurados o beneficiarios distintos del tomador
  tabla('asegurados_beneficiarios').slice(0, 4).forEach((f, i) => {
    const fila = `Tabla1[0].Fila1[${i}]`
    texto(i === 0 ? `${fila}.Celda2[0]` : `${fila}.#field[0]`, f.nombre)
    texto(`${fila}.#field[1]`, tipoDocPdf(f.tipo_documento, ['C.C.', 'C.E.', 'NUIP', 'PASAPORTE']))
    texto(i === 0 ? `${fila}.Celda4[0]` : `${fila}.#field[2]`, f.numero_documento)
    sinoLista(`${fila}.#field[3]`, siNoTexto(f.pep))
    sinoLista(`${fila}.#field[4]`, siNoTexto(f.obligaciones_otros_paises))
  })

  return pdf.save({ updateFieldAppearances: true })
}

export async function descargarSarlaft(d: DatosSarlaft, nombreArchivo: string, o?: OpcionesPdf) {
  const juridica = d.tipo_persona === 'juridica'
  const r = await fetch(`${import.meta.env.BASE_URL}plantillas/FCC_persona_${juridica ? 'juridica' : 'natural'}.pdf`)
  if (!r.ok) throw new Error('No se encontró la plantilla del formulario.')
  const bytes = await (juridica ? llenarPersonaJuridica : llenarPersonaNatural)(await r.arrayBuffer(), d, o)
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
