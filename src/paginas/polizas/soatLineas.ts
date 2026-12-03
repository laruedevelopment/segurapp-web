import type { VehiculoRunt } from '@/datos/runt'
import type { FilaSoat } from '@/datos/soatLogica'
import { textoDias } from '@/datos/vencimientosLogica'
import { aFecha, fmtFecha } from '@/lib/fechas'
import type { LineaSoat } from '@/paginas/reportes/excel'

const texto = (v: unknown) => (v == null || v === '' ? null : String(v))

export function aLineaSoat(f: FilaSoat, ficha: VehiculoRunt | undefined): LineaSoat {
  const v = f.vehiculo
  const d = ficha?.datos?.vehiculo ?? {}
  return {
    estado: f.estado === 'sin' ? 'Sin SOAT registrado' : textoDias(f.dias ?? 0),
    soatVence: f.soatVence ? aFecha(f.soatVence) : null,
    cliente: v.nombreCliente,
    placa: f.placa,
    telefono: v.tel,
    codigo: v.id,
    aseguradora: v.nombreAseg,
    ramo: v.ramo,
    producto: v.producto,
    polizaVence: aFecha(v.vence),
    asesor: v.asesor,
    soatAseguradora: ficha?.soat_aseguradora ?? null,
    clase: texto(d.vehicle_class),
    marca: texto(d.brand),
    linea: texto(d.line),
    modelo: texto(d.model_year),
    rtmVence: f.rtmVence ? aFecha(f.rtmVence) : null,
    proximo: f.proximo?.que ?? '',
    runt: !ficha ? 'Sin consultar' : `${ficha.encontrado ? 'Consultado' : 'No encontrado'} el ${fmtFecha(aFecha(ficha.consultado_en))}`,
  }
}
