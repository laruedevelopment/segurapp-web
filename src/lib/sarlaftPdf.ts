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

export async function llenarPersonaNatural(plantilla: ArrayBuffer | Uint8Array, d: DatosSarlaft, o: OpcionesPdf = {}): Promise<Uint8Array> {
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

export async function descargarPersonaNatural(d: DatosSarlaft, nombreArchivo: string, o?: OpcionesPdf) {
  const r = await fetch(`${import.meta.env.BASE_URL}plantillas/FCC_persona_natural.pdf`)
  if (!r.ok) throw new Error('No se encontró la plantilla del formulario.')
  const bytes = await llenarPersonaNatural(await r.arrayBuffer(), d, o)
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
