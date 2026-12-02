import type { VehiculoRunt } from '@/datos/runt'
import { aFecha, fmtFecha } from '@/lib/fechas'

const fecha = (v: string | null | undefined) => fmtFecha(aFecha(v ?? null)) || '—'

const CAMPOS: [string, string][] = [
  ['vehicle_class', 'Clase'], ['service_type', 'Servicio'], ['brand', 'Marca'], ['line', 'Línea'], ['model_year', 'Modelo'],
  ['body_type', 'Carrocería'], ['color', 'Color'], ['fuel_type', 'Combustible'], ['engine_displacement', 'Cilindraje (cc)'],
  ['total_passengers', 'Pasajeros'], ['load_capacity', 'Capacidad de carga'], ['vin', 'VIN'], ['engine_number', 'Motor'],
  ['chassis_number', 'Chasis'], ['traffic_authority', 'Organismo de tránsito'], ['registration_status', 'Estado del registro'],
]

function Bloque({ titulo, lineas }: { titulo: string; lineas: string[] }) {
  if (!lineas.length) return null
  return (
    <div>
      <div className="text-[12px] font-bold text-navy">{titulo}</div>
      {lineas.map((l, i) => <div key={i} className="text-[13px]">{l}</div>)}
    </div>
  )
}

/** Ficha del vehículo según el RUNT (lo guardado en la última consulta). */
export default function FichaRunt({ r }: { r: VehiculoRunt }) {
  if (!r.encontrado) {
    return <p className="text-[13px] text-ink-soft">El RUNT no encontró ese vehículo con el documento del cliente (consulta del {fecha(r.consultado_en)}). Puede que el propietario sea otro, por ejemplo en leasing.</p>
  }
  const d = r.datos ?? {}
  const v = d.vehiculo ?? {}
  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
        {CAMPOS.filter(([k]) => v[k] !== undefined).map(([k, nombre]) => (
          <div key={k} className="min-w-0">
            <dt className="text-[11.5px] text-ink-soft">{nombre}</dt>
            <dd className="truncate text-[13px] font-semibold" title={String(v[k])}>{String(v[k])}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-3 sm:grid-cols-2">
        <Bloque titulo="SOAT" lineas={(d.soat ?? []).map((s) => `${s.aseguradora ?? '—'} · No. ${s.numero ?? '—'} · vence ${fecha(s.vence)}`)} />
        <Bloque titulo="Revisión técnico-mecánica" lineas={(d.rtm ?? []).map((s) => `Vence ${fecha(s.vence)}${s.centro ? ` · ${s.centro}` : ''}`)} />
        <Bloque titulo="Responsabilidad civil" lineas={(d.rc ?? []).map((s) => `${s.aseguradora ?? '—'} · vence ${fecha(s.vence)}${s.vigente ? ' · vigente' : ''}`)} />
        <Bloque titulo="Prendas" lineas={(d.prendas ?? []).map((s) => `${s.acreedor ?? '—'}${s.fecha ? ` · desde ${fecha(s.fecha)}` : ''}`)} />
        <Bloque titulo="Embargos o limitaciones" lineas={(d.limitaciones ?? []).map((s) => [s.tipo, s.entidad, s.fecha ? fecha(s.fecha) : null].filter(Boolean).join(' · '))} />
        <Bloque titulo="Tarjeta de operación" lineas={d.tarjeta_operacion ? [[d.tarjeta_operacion.empresa, d.tarjeta_operacion.modalidad, `vence ${fecha(d.tarjeta_operacion.vence)}`].filter(Boolean).join(' · ')] : []} />
        <Bloque titulo="Blindaje" lineas={d.blindaje ? [`Blindado${d.blindaje.nivel ? `, nivel ${d.blindaje.nivel}` : ''}`] : []} />
      </div>
      <p className="text-[11.5px] text-ink-soft">Fuente: RUNT (consulta del {fecha(r.consultado_en)}). Confirme los datos antes de cotizar o expedir.</p>
    </div>
  )
}
