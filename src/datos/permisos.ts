import { useQuery } from '@tanstack/react-query'
import { esAdmin, useSesion } from '@/lib/sesion'
import { db } from '@/lib/supabase'

// Qué puede hacer cada rol en cada módulo. Lo define el administrador de la empresa; la base de datos
// es la que lo hace cumplir. El Administrador siempre puede todo.

export type Nivel = 'N' | 'V' | 'E'
export type RolAjustable = 'D' | 'S'
export const NIVELES: { valor: Nivel; etiqueta: string }[] = [
  { valor: 'N', etiqueta: 'Sin acceso' },
  { valor: 'V', etiqueta: 'Solo ver' },
  { valor: 'E', etiqueta: 'Ver y registrar' },
]

/** Solo los módulos que ya respetan estos permisos. */
export const MODULOS = [{ clave: 'sarlaft', nombre: 'SARLAFT', detalle: 'Formularios de conocimiento del cliente, con sus ingresos y patrimonio' }]

export const CLAVE_PERMISOS = ['permisos'] as const

/** Nivel de quien tiene la sesión. Mientras se consulta: sin definir; si falla: sin acceso. */
export function useNivel(modulo: string, activo = true): Nivel | undefined {
  const usuario = useSesion()?.usuario
  const admin = esAdmin(usuario)
  const q = useQuery({
    queryKey: [...CLAVE_PERMISOS, 'mio', modulo, usuario?.id],
    queryFn: async () => {
      const { data, error } = await db.rpc('nivel_modulo', { p_modulo: modulo })
      if (error) throw error
      return data as Nivel
    },
    enabled: activo && !!usuario && !admin,
    staleTime: 60_000,
    retry: false,
  })
  if (!activo || !usuario) return 'N'
  if (admin) return 'E'
  return q.isError ? 'N' : q.data
}

export async function listarPermisos(): Promise<{ modulo: string; rol: RolAjustable; nivel: Nivel }[]> {
  const { data, error } = await db.from('permisos_modulo').select('modulo, rol, nivel')
  if (error) throw error
  return (data ?? []) as unknown as { modulo: string; rol: RolAjustable; nivel: Nivel }[]
}

export async function guardarPermiso(modulo: string, rol: RolAjustable, nivel: Nivel, usuarioId: number) {
  const { error } = await db.from('permisos_modulo').upsert({ modulo, rol, nivel, usuario_id: usuarioId, factualizado: new Date().toISOString() }, { onConflict: 'modulo,rol' })
  if (error) throw error
}
