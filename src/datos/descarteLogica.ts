import { placasDePoliza } from '@/lib/placa'
import { gestionDeFilas, type GestionRunt } from './runtGestionLogica'
import { esRecordatorioVacio, esRegistroSoat } from './soatRtmLogica'
import type { Vencimiento } from './vencimientos'

// Descartar un recordatorio que ya no interesa (se vendió el carro, no se asegura…). No borra nada:
// en los de SOAT y técnico-mecánica descarta la placa para ese cliente; en los demás deja el
// seguimiento en "No renueva" con el motivo.

export const MARCA_DESCARTE = 'Descartado: '

/** Los recordatorios (sin número ni prima) y las filas de técnico-mecánica se pueden descartar. */
export const sePuedeDescartar = (v: Vencimiento) =>
  !!v.rtm || esRecordatorioVacio({ nombre_ramo: v.nombreRamo, nombre_prod: v.nombreProd, nro_poliza: v.nroPoliza, prima_poliza: v.prima })

/** Las placas que se descartan con esa fila; vacío si no es de SOAT ni de técnico-mecánica. */
export const placasDeDescarte = (v: Pick<Vencimiento, 'rtm' | 'bien' | 'nombreRamo' | 'nombreProd'>) =>
  v.rtm || esRegistroSoat(v.nombreRamo, v.nombreProd) ? placasDePoliza(v.bien) : []

export const estaDescartado = (v: Vencimiento) => !!v.descartado || (v.estado === 'N' && !!v.nota?.startsWith(MARCA_DESCARTE))

/** Los recordatorios de SOAT de placas descartadas (en SOAT/RTM o aquí) quedan como "No renueva". */
export function aplicarDescartes(filas: Vencimiento[], gestiones: GestionRunt[]): Vencimiento[] {
  if (!gestiones.some((g) => g.descartado)) return filas
  const de = gestionDeFilas(gestiones)
  return filas.map((v) => {
    if (!sePuedeDescartar(v)) return v
    const placas = placasDeDescarte(v)
    const todas = placas.length > 0 && placas.every((placa) => de({ placa, vehiculo: { clienteId: v.clienteId } } as Parameters<typeof de>[0])?.descartado)
    return todas ? { ...v, estado: 'N' as const, descartado: true } : v
  })
}
