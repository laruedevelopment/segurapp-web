import { lazy } from 'react'
import type { RouteObject } from 'react-router'
import { Diferida, SoloRol } from '@/components/layout/guardas'
import { EN_REVISION } from '@/lib/novedades'

const Mensajes = lazy(() => import('./Mensajes'))

// Solo el Administrador cambia los textos.
export const rutasMensajes: RouteObject[] = EN_REVISION
  ? [{ path: 'mensajes', element: <SoloRol rol="admin"><Diferida><Mensajes /></Diferida></SoloRol> }]
  : []
