import type { Vencimiento } from '@/datos/vencimientos'
import { aFecha } from '@/lib/fechas'
import type { LineaVencimiento } from '@/paginas/reportes/excel'

export const aLineaVencimiento = (v: Vencimiento): LineaVencimiento => ({
  dias: v.dias,
  vence: aFecha(v.vence),
  cliente: v.nombreCliente,
  bien: v.bien,
  codigo: v.polizaId,
  nro: v.nroPoliza,
  aseguradora: v.nombreAseg,
  ramo: v.nombreRamo,
  producto: v.nombreProd,
  prima: v.prima,
  valor: v.valor ?? 0,
  asesor: v.nombreAsesor,
})
