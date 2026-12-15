import { lazy } from 'react'
import type { RouteObject } from 'react-router'
import { Diferida } from '@/components/layout/guardas'
import { RECORDATORIOS_OFERTA } from '@/lib/novedades'

const Recordatorios = lazy(() => import('./Recordatorios'))

// Recordatorios para ofrecer seguros más adelante: solo en pruebas hasta su aprobación.
export const rutasRecordatorios: RouteObject[] = RECORDATORIOS_OFERTA
  ? [{ path: 'recordatorios', element: <Diferida><Recordatorios /></Diferida> }]
  : []
