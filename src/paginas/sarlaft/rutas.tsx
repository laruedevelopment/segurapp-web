import { lazy } from 'react'
import type { RouteObject } from 'react-router'
import { Diferida } from '@/components/layout/guardas'
import { SARLAFT } from '@/lib/novedades'

const Sarlaft = lazy(() => import('./Sarlaft'))
const FichaSarlaft = lazy(() => import('./FichaSarlaft'))

export const rutasSarlaft: RouteObject[] = SARLAFT
  ? [
      { path: 'sarlaft', element: <Diferida><Sarlaft /></Diferida> },
      { path: 'sarlaft/:doc', element: <Diferida><FichaSarlaft /></Diferida> },
    ]
  : []
