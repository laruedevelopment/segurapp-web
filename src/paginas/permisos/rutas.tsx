import { lazy } from 'react'
import type { RouteObject } from 'react-router'
import { Diferida, SoloRol } from '@/components/layout/guardas'
import { SARLAFT } from '@/lib/novedades'

const Permisos = lazy(() => import('./Permisos'))

export const rutasPermisos: RouteObject[] = SARLAFT
  ? [{ path: 'permisos', element: <SoloRol rol="admin"><Diferida><Permisos /></Diferida></SoloRol> }]
  : []
