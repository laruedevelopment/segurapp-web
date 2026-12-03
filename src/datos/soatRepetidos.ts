import { db } from '@/lib/supabase'
import { hoy } from '@/lib/fechas'
import { agruparSoatRepetidos, type GrupoSoat } from './soatRepetidosLogica'

export const CLAVE_SOAT_REPETIDOS = ['polizas', 'soat-repetidos'] as const

interface Fila {
  id: number
  cliente_id: number | null
  nombre_cliente: string | null
  nombre_aseg: string | null
  nombre_asesor: string | null
  nombre_prod: string | null
  nro_poliza: string | null
  prima_poliza: number | null
  bien_asegurado: string | null
  obs_poliza: string | null
  ffin_poliza: string
  fcreado: string | null
}

async function todas(filtro: string, desde: string): Promise<Fila[]> {
  const salida: Fila[] = []
  for (let i = 0; ; i += 1000) {
    const { data, error } = await db
      .from('vw_polizas_busqueda')
      .select('id, cliente_id, nombre_cliente, nombre_aseg, nombre_asesor, nombre_prod, nro_poliza, prima_poliza, bien_asegurado, obs_poliza, ffin_poliza, fcreado')
      .or(filtro)
      .neq('estado_poliza_id', 'A')
      .gte('ffin_poliza', desde)
      .order('id')
      .range(i, i + 999)
    if (error) throw error
    const filas = (data ?? []) as unknown as Fila[]
    salida.push(...filas)
    if (filas.length < 1000) return salida
  }
}

/** Grupos de SOAT repetidos entre los vigentes y los vencidos en los últimos 90 días. */
export async function listarSoatRepetidos(): Promise<GrupoSoat[]> {
  const h = hoy()
  const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 90)
  const desde = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const [soats, vehiculos] = await Promise.all([todas('nombre_ramo.eq.SOAT,nombre_prod.ilike.*SOAT*', desde), todas('nombre_ramo.in.(LIVIANOS,PESADOS)', desde)])
  return agruparSoatRepetidos(
    soats.map((f) => ({
      id: f.id, clienteId: f.cliente_id, nombreCliente: f.nombre_cliente, nombreAseg: f.nombre_aseg, asesor: f.nombre_asesor, producto: f.nombre_prod,
      nro: f.nro_poliza, prima: Number(f.prima_poliza ?? 0), bien: f.bien_asegurado, obs: f.obs_poliza, vence: f.ffin_poliza, creado: f.fcreado,
    })),
    vehiculos.map((f) => ({ clienteId: f.cliente_id, bien: f.bien_asegurado, obs: f.obs_poliza, vence: f.ffin_poliza })),
  )
}
