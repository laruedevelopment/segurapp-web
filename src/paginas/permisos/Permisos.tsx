import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Cargando, MensajeError, Tarjeta } from '@/components/ui/basicos'
import { SelectorSimple } from '@/components/ui/campos'
import { CLAVE_PERMISOS, guardarPermiso, listarPermisos, MODULOS, NIVELES, type Nivel, type RolAjustable } from '@/datos/permisos'
import { causaAmigable, mensajeAmigable } from '@/lib/errores'
import { useSesion } from '@/lib/sesion'

const ROLES: { rol: RolAjustable; nombre: string }[] = [
  { rol: 'D', nombre: 'Digitador' },
  { rol: 'S', nombre: 'Comisiones' },
]

/** El administrador decide qué puede hacer cada rol en cada módulo. */
export default function Permisos() {
  const qc = useQueryClient()
  const usuarioId = useSesion()?.usuario.id
  const consulta = useQuery({ queryKey: [...CLAVE_PERMISOS, 'todos'], queryFn: listarPermisos, retry: false })
  const guardar = useMutation({
    mutationFn: (d: { modulo: string; rol: RolAjustable; nivel: Nivel }) => guardarPermiso(d.modulo, d.rol, d.nivel, usuarioId!),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: CLAVE_PERMISOS })
      toast.success('Permiso guardado.')
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo guardar')),
  })
  const nivelDe = (modulo: string, rol: RolAjustable) => consulta.data?.find((p) => p.modulo === modulo && p.rol === rol)?.nivel ?? 'N'

  return (
    <div className="flex h-full flex-col">
      <EncabezadoPagina titulo="Permisos" subtitulo="Qué puede hacer cada rol. El Administrador siempre puede todo." volver="/" />
      <Contenido className="flex max-w-4xl flex-col gap-3">
        {consulta.isPending ? (
          <Cargando />
        ) : consulta.isError ? (
          <MensajeError error={mensajeAmigable(consulta.error, 'No se pudieron leer los permisos')} />
        ) : (
          MODULOS.map((m) => (
            <Tarjeta key={m.clave} className="flex flex-col gap-3 p-4">
              <div>
                <h2 className="text-[15px] font-bold">{m.nombre}</h2>
                <p className="text-[13px] text-ink-soft">{m.detalle}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {ROLES.map((r) => (
                  <label key={r.rol} className="flex flex-col gap-1">
                    <span className="text-[12px] font-semibold text-ink-soft">{r.nombre}</span>
                    <SelectorSimple valor={nivelDe(m.clave, r.rol)} opciones={NIVELES} disabled={guardar.isPending} onCambio={(v) => v && guardar.mutate({ modulo: m.clave, rol: r.rol, nivel: v })} />
                  </label>
                ))}
              </div>
            </Tarjeta>
          ))
        )}
        <p className="text-[12.5px] text-ink-soft">Por ahora solo el módulo SARLAFT usa estos permisos. Los demás siguen como siempre.</p>
      </Contenido>
    </div>
  )
}
