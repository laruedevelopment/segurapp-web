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
import { NOVEDADES } from '@/lib/novedades'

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

/** Hoja de vencimientos y recordatorios, en el orden pedido por la agencia (sin teléfono). */
function hojaVencimientos(filas: FilaReporte[], hoy: Date): WorkSheet {
  return hoja(
    [
      ['Vence', 'F. Vencimiento', 'Cliente', 'Bien Asegurado', 'Código', 'Nro Póliza', 'Aseguradora', 'Ramo', 'Producto', 'Prima', 'Valor Póliza', 'Asesor'],
      ...filas.map((r) => {
        const p = r.p
        const dias = diasParaVencer(r, hoy)
        return [
          dias == null ? '' : textoDias(dias),
          fecha(r.ffin),
          texto(p.nombre_cliente),
          texto(nombreBien(p.bien_asegurado, p.nombre_ramo, p.nombre_prod, p.obs_poliza)),
          p.id,
          texto(p.nro_poliza),
          texto(p.nombre_aseg),
          texto(p.nombre_ramo),
          texto(p.nombre_prod),
          dinero(r.prima),
          dinero(p.valor_poliza ?? 0),
          texto(p.nombre_asesor),
        ]
      }),
    ],
    [18, 14, 34, 28, 9, 22, 24, 20, 26, 14, 14, 24],
  )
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
