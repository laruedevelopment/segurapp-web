import { createContext, useContext } from 'react'
import type { VehiculoRunt } from '@/datos/runt'

export interface ConsultaHecha {
  placa: string
  registro: VehiculoRunt
  /** Ya estaba consultado hace poco: no gastó cupo. */
  guardado: boolean
}

/** Cómo mostrar el resultado de una consulta; null donde no hay ventana (se muestra en la misma tarjeta). */
export const ContextoResultadoRunt = createContext<((c: ConsultaHecha) => void) | null>(null)

export const useMostrarResultadoRunt = () => useContext(ContextoResultadoRunt)
