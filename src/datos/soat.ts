import { db } from '@/lib/supabase'
import { hoy } from '@/lib/fechas'
import { NOVEDADES, SOAT_RTM, SOAT_TODAS } from '@/lib/novedades'
import { placasDePoliza } from '@/lib/placa'
import { listarRunt } from './runt'
import { cruzarSoat, placasDeSoat, type FilaSoat, type SoatRegistro, type VehiculoPoliza } from './soatLogica'

export const CLAVE_SOAT = ['soat-todo-riesgo'] as const
const RAMOS_VEHICULO = ['LIVIANOS', 'PESADOS']
/** Además de esos ramos, las pólizas de vehículo que estén en otros (motos, responsabilidad civil de vehículos…). */
const OTRAS_DE_VEHICULO = `nombre_ramo.in.(${RAMOS_VEHICULO.join(',')}),nombre_ramo.ilike.*MOTO*,nombre_prod.ilike.*MOTO*,nombre_prod.ilike.*AUTOMOVIL*,nombre_prod.ilike.*VEHICUL*,nombre_prod.ilike.*VEHÍCUL*`
const ES_SOAT = 'nombre_ramo.eq.SOAT,nombre_prod.ilike.*SOAT*'
/** Un registro de SOAT sigue en la lista hasta estos días después de vencido. */
const DIAS_SOAT_SIN_POLIZA = 90
const COLUMNAS = 'id, cliente_id, nombre_cliente, tel_cliente, bien_asegurado, obs_poliza, nombre_ramo, nombre_prod, nombre_aseg, nombre_asesor, ffin_poliza'

interface FilaVista {
  id: number
  cliente_id: number | null
  nombre_cliente: string | null
  tel_cliente: string | null
  bien_asegurado: string | null
  obs_poliza: string | null
  nombre_ramo: string | null
  nombre_prod: string | null
  nombre_aseg: string | null
  nombre_asesor: string | null
  ffin_poliza: string
}

async function paginar<T>(consulta: (desde: number, hasta: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const todo: T[] = []
  for (let i = 0; ; i += 1000) {
    const { data, error } = await consulta(i, i + 999)
    if (error) throw error
    const filas = (data ?? []) as T[]
    todo.push(...filas)
    if (filas.length < 1000) return todo
  }
}

/** Pólizas vigentes de vehículos cruzadas con los SOAT de sus clientes. */
export async function listarSoatVehiculos(): Promise<FilaSoat[]> {
  const h = hoy()
  const hoyIso = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`
  const polizas = await paginar<FilaVista>((d, a) => {
    const base = db.from('vw_polizas_busqueda').select(COLUMNAS)
    return (SOAT_TODAS ? base.or(OTRAS_DE_VEHICULO) : base.in('nombre_ramo', RAMOS_VEHICULO))
      .neq('estado_poliza_id', 'A')
      .gte('ffin_poliza', hoyIso)
      .order('id')
      .range(d, a)
  })
  const aVehiculo = (p: FilaVista): VehiculoPoliza => ({
    id: p.id,
    clienteId: p.cliente_id,
    nombreCliente: p.nombre_cliente,
    tel: p.tel_cliente,
    bien: p.bien_asegurado,
    obs: p.obs_poliza,
    ramo: p.nombre_ramo,
    producto: p.nombre_prod,
    nombreAseg: p.nombre_aseg,
    asesor: p.nombre_asesor,
    vence: p.ffin_poliza,
  })
  const esSoat = (p: FilaVista) => /SOAT|RECORDATORIO/i.test(`${p.nombre_ramo ?? ''} ${p.nombre_prod ?? ''}`)
  const vehiculos = (SOAT_TODAS ? polizas.filter((p) => !esSoat(p)) : polizas).map(aVehiculo)

  // Placas que solo tienen registrado el SOAT (vigente o vencido hace poco).
  let soloSoat: VehiculoPoliza[] = []
  if (SOAT_TODAS) {
    const d90 = new Date(h.getFullYear(), h.getMonth(), h.getDate() - DIAS_SOAT_SIN_POLIZA)
    const desde = `${d90.getFullYear()}-${String(d90.getMonth() + 1).padStart(2, '0')}-${String(d90.getDate()).padStart(2, '0')}`
    soloSoat = (
      await paginar<FilaVista>((d, a) =>
        db.from('vw_polizas_busqueda').select(COLUMNAS).or(ES_SOAT).neq('estado_poliza_id', 'A').gte('ffin_poliza', desde).order('id').range(d, a),
      )
    ).map(aVehiculo)
  }

  const clientes = [...new Set(vehiculos.map((v) => v.clienteId).filter((x): x is number => x != null))]
  const soats: SoatRegistro[] = soloSoat.map((v) => ({ clienteId: v.clienteId, bien: v.bien, obs: v.obs, vence: v.vence }))
  for (let i = 0; i < clientes.length; i += 40) {
    const lote = clientes.slice(i, i + 40)
    const filas = await paginar<{ cliente_id: number | null; bien_asegurado: string | null; obs_poliza?: string | null; ffin_poliza: string | null }>((d, a) => {
      const base = db.from('vw_polizas_busqueda').select('cliente_id, bien_asegurado, obs_poliza, ffin_poliza')
      // Con las novedades también cuentan los SOAT anotados como recordatorio (producto con "SOAT").
      return (NOVEDADES ? base.or('nombre_ramo.eq.SOAT,nombre_prod.ilike.*SOAT*') : base.eq('nombre_ramo', 'SOAT'))
        .neq('estado_poliza_id', 'A')
        .not('ffin_poliza', 'is', null)
        .in('cliente_id', lote)
        .order('id')
        .range(d, a)
    })
    for (const f of filas) if (f.ffin_poliza) soats.push({ clienteId: f.cliente_id, bien: f.bien_asegurado, obs: SOAT_TODAS ? f.obs_poliza : null, vence: f.ffin_poliza })
  }
  const rtm = new Map<string, string>()
  // Lo que ya se consultó en el RUNT también cuenta como SOAT conocido de esa placa.
  if (NOVEDADES) {
    const placas = [...new Set([...vehiculos.flatMap((v) => placasDePoliza(v.bien, v.obs)), ...soloSoat.flatMap((v) => placasDeSoat(v.bien, v.obs))])]
    for (const r of await listarRunt(placas)) {
      if (r.soat_vence) soats.push({ clienteId: null, bien: r.placa, vence: r.soat_vence })
      if (SOAT_RTM && r.rtm_vence) rtm.set(r.placa, r.rtm_vence)
    }
  }
  return cruzarSoat(vehiculos, soats, h, soloSoat, rtm)
}
