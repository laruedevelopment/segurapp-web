// Exportación del tablero a Excel (mismas 5 hojas de la app Flutter). Las
// fechas van como fechas reales de Excel (se pueden ordenar y filtrar) y los
// montos como números.

import { ES_AMBIENTE_PRUEBAS } from '@/lib/ambiente'
import { etiquetaOrigen } from '@/paginas/polizas/formulario/origen'
import { nombreBien } from '@/lib/placa'
import * as XLSX from 'xlsx'
import type { CellObject, WorkSheet } from 'xlsx'
import { agrupar, diasParaVencer, type Dimension, type FilaReporte } from './calculos'
import { textoDias } from '@/datos/vencimientosLogica'
import { NOVEDADES, SOAT_RTM } from '@/lib/novedades'

const FMT_FECHA = 'dd/mm/yyyy'
const FMT_FECHA_HORA = 'dd/mm/yyyy hh:mm'
// Sin centavos si el valor es entero (con '#,##0.##' Excel deja el separador decimal colgando: "1.875.673,").
const FMT_PESOS = '#,##0'
const FMT_PESOS_CENTAVOS = '#,##0.00'

const EPOCA_EXCEL = Date.UTC(1899, 11, 30)

/** Número de serie de Excel para el día y la hora (locales) de [d]. */
export function serialExcel(d: Date, conHora = false): number {
  const utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), conHora ? d.getHours() : 0, conHora ? d.getMinutes() : 0, conHora ? d.getSeconds() : 0)
  return (utc - EPOCA_EXCEL) / 86_400_000
}

type Celda = CellObject | string | number | null

const fecha = (d: Date | null): Celda => (d ? { t: 'n', v: serialExcel(d), z: FMT_FECHA } : null)
const fechaHora = (d: Date | null): Celda => (d ? { t: 'n', v: serialExcel(d, true), z: FMT_FECHA_HORA } : null)
const dinero = (n: number | null | undefined): Celda => (n == null ? null : { t: 'n', v: n, z: Number.isInteger(n) ? FMT_PESOS : FMT_PESOS_CENTAVOS })
const texto = (s: string | null | undefined): Celda => s ?? ''

function hoja(filas: Celda[][], anchos: number[]): WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet(filas)
  ws['!cols'] = anchos.map((wch) => ({ wch }))
  return ws
}

function hojaGrupo(filas: FilaReporte[], dim: Dimension, titulo: string): WorkSheet {
  return hoja(
    [
      [titulo, 'Pólizas', 'Prima Total'],
      ...agrupar(filas, dim, true).map((g) => [g.nombre, g.cantidad, dinero(g.prima)]),
    ],
    [40, 10, 18],
  )
}

export function construirLibro(filas: FilaReporte[], porVencer: FilaReporte[], hoy: Date, nombreHojaVencimientos = 'Vencimientos'): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()

  XLSX.utils.book_append_sheet(
    wb,
    hoja(
      [
        [
          'Cód', 'Nro Póliza', 'Cliente', 'Bien Asegurado', 'Doc. Cliente', 'Aseguradora', 'Ramo', 'Producto',
          'F. Inicio', 'F. Vencimiento', 'Prima', 'Valor Póliza', 'Valor Asegurado', 'F. Expedición', 'Asesor',
          'F. Registro', 'F. Ult. Mod', 'Usuario',
          ...(ES_AMBIENTE_PRUEBAS ? ['Origen'] : []),
        ],
        ...filas.map((r) => {
          const p = r.p
          return [
            p.id,
            texto(p.nro_poliza),
            texto(p.nombre_cliente),
            texto(nombreBien(p.bien_asegurado, p.nombre_ramo, p.nombre_prod, p.obs_poliza)),
            texto(p.doc_cliente),
            texto(p.nombre_aseg),
            texto(p.nombre_ramo),
            texto(p.nombre_prod),
            fecha(r.fini),
            fecha(r.ffin),
            dinero(r.prima),
            dinero(p.valor_poliza ?? 0),
            dinero(p.vlraseg_poliza),
            fecha(r.fexp),
            texto(p.nombre_asesor),
            fechaHora(r.fcreado),
            fechaHora(r.fultmod),
            texto(p.apodo_usuario),
            ...(ES_AMBIENTE_PRUEBAS ? [texto(etiquetaOrigen(p.origen))] : []),
          ]
        }),
      ],
      [8, 18, 34, 28, 16, 24, 20, 24, 12, 13, 14, 14, 16, 13, 24, 16, 16, 12, ...(ES_AMBIENTE_PRUEBAS ? [20] : [])],
    ),
    'Pólizas',
  )
  XLSX.utils.book_append_sheet(wb, hojaGrupo(filas, 'aseg', 'Aseguradora'), 'Por Aseguradora')
  XLSX.utils.book_append_sheet(wb, hojaGrupo(filas, 'ramo', 'Ramo'), 'Por Ramo')
  XLSX.utils.book_append_sheet(wb, hojaGrupo(filas, 'asesor', 'Asesor'), 'Por Asesor')
  if (NOVEDADES) {
    XLSX.utils.book_append_sheet(wb, hojaVencimientos(porVencer, hoy), nombreHojaVencimientos)
    return wb
  }
  XLSX.utils.book_append_sheet(
    wb,
    hoja(
      [
        ['Cód', 'Nro Póliza', 'Cliente', 'Bien Asegurado', 'Aseguradora', 'Ramo', 'Producto', 'F. Vencimiento', 'Días restantes', 'Prima', 'Asesor'],
        ...porVencer.map((r) => [
          r.p.id,
          texto(r.p.nro_poliza),
          texto(r.p.nombre_cliente),
          texto(nombreBien(r.p.bien_asegurado, r.p.nombre_ramo, r.p.nombre_prod, r.p.obs_poliza)),
          texto(r.p.nombre_aseg),
          texto(r.p.nombre_ramo),
          texto(r.p.nombre_prod),
          fecha(r.ffin),
          diasParaVencer(r, hoy),
          dinero(r.prima),
          texto(r.p.nombre_asesor),
        ]),
      ],
      [8, 18, 34, 28, 24, 20, 24, 13, 13, 14, 24],
    ),
    nombreHojaVencimientos,
  )
  return wb
}

/** Una línea de la lista de vencimientos, venga del tablero o de la pantalla de seguimiento. */
export interface LineaVencimiento {
  dias: number | null
  vence: Date | null
  cliente: string | null
  bien: string | null
  codigo: number
  nro: string | null
  aseguradora: string | null
  ramo: string | null
  producto: string | null
  prima: number
  valor: number
  asesor: string | null
}

export const ENCABEZADO_VENCIMIENTOS = ['Vence', 'F. Vencimiento', 'Cliente', 'Bien Asegurado', 'Código', 'Nro Póliza', 'Aseguradora', 'Ramo', 'Producto', 'Prima', 'Valor Póliza', 'Asesor']

const aLinea = (r: FilaReporte, hoy: Date): LineaVencimiento => ({
  dias: diasParaVencer(r, hoy),
  vence: r.ffin,
  cliente: r.p.nombre_cliente,
  bien: nombreBien(r.p.bien_asegurado, r.p.nombre_ramo, r.p.nombre_prod, r.p.obs_poliza),
  codigo: r.p.id,
  nro: r.p.nro_poliza,
  aseguradora: r.p.nombre_aseg,
  ramo: r.p.nombre_ramo,
  producto: r.p.nombre_prod,
  prima: r.prima,
  valor: r.p.valor_poliza ?? 0,
  asesor: r.p.nombre_asesor,
})

/** Hoja de vencimientos y recordatorios, en el orden pedido por la agencia (sin teléfono). */
function hojaLineas(lineas: LineaVencimiento[]): WorkSheet {
  return hoja(
    [
      ENCABEZADO_VENCIMIENTOS,
      ...lineas.map((l) => [
        l.dias == null ? '' : textoDias(l.dias),
        fecha(l.vence),
        texto(l.cliente),
        texto(l.bien),
        l.codigo,
        texto(l.nro),
        texto(l.aseguradora),
        texto(l.ramo),
        texto(l.producto),
        dinero(l.prima),
        dinero(l.valor),
        texto(l.asesor),
      ]),
    ],
    [18, 14, 34, 28, 9, 22, 24, 20, 26, 14, 14, 24],
  )
}

const hojaVencimientos = (filas: FilaReporte[], hoy: Date) => hojaLineas(filas.map((r) => aLinea(r, hoy)))

export function construirLibroLineas(lineas: LineaVencimiento[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, hojaLineas(lineas), 'Vencimientos')
  return wb
}

/** Descarga la lista de la pantalla de Vencimientos con el mismo detalle del tablero. */
/** Un vehículo de la pantalla de SOAT, con lo que se sepa del RUNT. */
export interface LineaSoat {
  estado: string
  soatVence: Date | null
  cliente: string | null
  placa: string
  telefono: string | null
  codigo: number
  aseguradora: string | null
  ramo: string | null
  producto: string | null
  polizaVence: Date | null
  asesor: string | null
  soatAseguradora: string | null
  clase: string | null
  marca: string | null
  linea: string | null
  modelo: string | null
  runt: string
  rtmVence?: Date | null
  proximo?: string
}

const COLUMNAS_RTM = SOAT_RTM ? ['Vence RTM', 'Próximo a vencer'] : []
export const ENCABEZADO_SOAT = ['Estado SOAT', 'Vence SOAT', 'Cliente', 'Placa', 'Teléfono', 'Código póliza', 'Aseguradora póliza', 'Ramo', 'Producto', 'Vence póliza', 'Asesor', 'SOAT con', 'Clase', 'Marca', 'Línea', 'Modelo', 'Consulta RUNT', ...COLUMNAS_RTM]

export function construirLibroSoat(lineas: LineaSoat[]) {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(
    wb,
    hoja(
      [
        ENCABEZADO_SOAT,
        ...lineas.map((l) => [
          l.estado,
          fecha(l.soatVence),
          texto(l.cliente),
          l.placa,
          texto(l.telefono),
          l.codigo,
          texto(l.aseguradora),
          texto(l.ramo),
          texto(l.producto),
          fecha(l.polizaVence),
          texto(l.asesor),
          texto(l.soatAseguradora),
          texto(l.clase),
          texto(l.marca),
          texto(l.linea),
          texto(l.modelo),
          l.runt,
          ...(SOAT_RTM ? [fecha(l.rtmVence ?? null), l.proximo ?? ''] : []),
        ]),
      ],
      [20, 12, 36, 10, 16, 12, 22, 14, 24, 12, 24, 28, 14, 16, 18, 8, 26, ...(SOAT_RTM ? [12, 16] : [])],
    ),
    'SOAT',
  )
  return wb
}

export function descargarSoat(lineas: LineaSoat[]) {
  XLSX.writeFile(construirLibroSoat(lineas), `soat_${marcaHora()}.xlsx`, { compression: true })
}

export function descargarLineas(lineas: LineaVencimiento[]) {
  XLSX.writeFile(construirLibroLineas(lineas), `vencimientos_${marcaHora()}.xlsx`, { compression: true })
}

export function construirLibroVencimientos(filas: FilaReporte[], hoy: Date): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, hojaVencimientos(filas, hoy), 'Vencimientos')
  return wb
}

const dos = (n: number) => String(n).padStart(2, '0')

const marcaHora = () => {
  const n = new Date()
  return `${n.getFullYear()}${dos(n.getMonth() + 1)}${dos(n.getDate())}_${dos(n.getHours())}${dos(n.getMinutes())}`
}

/** Genera y descarga vencimientos_AAAAMMDD_HHMM.xlsx (una sola hoja). */
export function descargarVencimientos(filas: FilaReporte[], hoy: Date) {
  XLSX.writeFile(construirLibroVencimientos(filas, hoy), `vencimientos_${marcaHora()}.xlsx`, { compression: true })
}

/** Genera y descarga polizas_AAAAMMDD_HHMM.xlsx. */
export function descargarExcel(filas: FilaReporte[], porVencer: FilaReporte[], hoy: Date, nombreHojaVencimientos?: string) {
  const wb = construirLibro(filas, porVencer, hoy, nombreHojaVencimientos)
  const n = new Date()
  const nombre = `polizas_${n.getFullYear()}${dos(n.getMonth() + 1)}${dos(n.getDate())}_${dos(n.getHours())}${dos(n.getMinutes())}.xlsx`
  XLSX.writeFile(wb, nombre, { compression: true })
}
