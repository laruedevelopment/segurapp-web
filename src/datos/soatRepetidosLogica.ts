import { placasDePoliza } from '@/lib/placa'
import { placasDeSoat } from './soatLogica'

// Registros de SOAT (y recordatorios) de la misma placa con el mismo vencimiento: cuál conviene
// dejar y cuáles sobran. Nada se elimina aquí: solo se propone.

export interface RegistroSoat {
  id: number
  clienteId: number | null
  nombreCliente: string | null
  nombreAseg: string | null
  asesor: string | null
  producto: string | null
  nro: string | null
  prima: number
  bien: string | null
  obs: string | null
  /** AAAA-MM-DD (puede traer hora). */
  vence: string
  creado: string | null
}

export interface PolizaDeVehiculo {
  clienteId: number | null
  bien: string | null
  obs: string | null
  vence: string
}

export interface GrupoSoat {
  clave: string
  placa: string
  vence: string
  /** El que se propone dejar va primero. */
  registros: RegistroSoat[]
  /** Recordatorios vacíos (sin número ni prima) que sobran. Uno con número o prima es un SOAT vendido. */
  sobrantes: number[]
  /** Todos del mismo cliente: no hay duda de a quién pertenece. */
  mismoCliente: boolean
}

const esVendido = (r: RegistroSoat) => !!r.nro?.trim() || r.prima > 0

export function agruparSoatRepetidos(registros: RegistroSoat[], vehiculos: PolizaDeVehiculo[]): GrupoSoat[] {
  // Cliente actual de cada placa: el de su póliza de vehículo que vence más tarde.
  const dueno = new Map<string, PolizaDeVehiculo>()
  for (const v of vehiculos) {
    for (const placa of placasDePoliza(v.bien, v.obs)) {
      const m = dueno.get(placa)
      if (!m || v.vence > m.vence) dueno.set(placa, v)
    }
  }
  const grupos = new Map<string, { placa: string; vence: string; registros: RegistroSoat[] }>()
  for (const r of registros) {
    const placa = [...placasDeSoat(r.bien, r.obs)].sort().join(' · ')
    if (!placa) continue
    const vence = r.vence.slice(0, 10)
    const clave = `${placa}|${vence}`
    const g = grupos.get(clave) ?? { placa, vence, registros: [] }
    g.registros.push(r)
    grupos.set(clave, g)
  }
  const salida: GrupoSoat[] = []
  for (const [clave, g] of grupos) {
    if (g.registros.length < 2) continue
    const actual = dueno.get(g.placa)?.clienteId
    const peso = (r: RegistroSoat) => (esVendido(r) ? 100 : 0) + (actual != null && r.clienteId === actual ? 10 : 0)
    const orden = [...g.registros].sort((a, b) => peso(b) - peso(a) || b.id - a.id)
    salida.push({
      clave,
      placa: g.placa,
      vence: g.vence,
      registros: orden,
      sobrantes: orden.slice(1).filter((r) => !esVendido(r)).map((r) => r.id),
      mismoCliente: new Set(orden.map((r) => r.clienteId)).size === 1,
    })
  }
  return salida.sort((a, b) => b.vence.localeCompare(a.vence) || a.placa.localeCompare(b.placa))
}

/** Si la persona prefiere dejar otro, sobran los demás recordatorios vacíos. */
export const sobrantesSiSeDeja = (g: GrupoSoat, id: number) => g.registros.filter((r) => r.id !== id && !esVendido(r)).map((r) => r.id)
