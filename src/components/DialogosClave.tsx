import { useState } from 'react'
import { Copy, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Aviso } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Campo, Input } from '@/components/ui/campos'
import { Dialogo } from '@/components/ui/dialogo'
import { cambiarMiClave } from '@/datos/claves'
import { errorClaveNueva, mensajeCambioClave, MIN_CLAVE } from '@/datos/clavesLogica'
import { causaAmigable } from '@/lib/errores'
import { actualizarUsuarioSesion } from '@/lib/sesion'

/**
 * Cambiar la propia contraseña. Con [obligatorio] (la que le dio un administrador es temporal) no se
 * puede cerrar: hay que cambiarla o cerrar sesión.
 */
export function DialogoCambiarClave({ obligatorio = false, onCerrar, onSalir }: { obligatorio?: boolean; onCerrar: () => void; onSalir?: () => void }) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [ver, setVer] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    const falla = errorClaveNueva(actual, nueva, confirmacion)
    if (falla) {
      setError(falla)
      return
    }
    setGuardando(true)
    setError(null)
    try {
      const r = await cambiarMiClave(actual, nueva)
      if (r !== 'ok') {
        setError(mensajeCambioClave(r))
        return
      }
      actualizarUsuarioSesion({ clave_temporal: false })
      toast.success(mensajeCambioClave('ok'))
      onCerrar()
    } catch (err) {
      setError(causaAmigable(err, 'No se pudo cambiar la contraseña'))
    } finally {
      setGuardando(false)
    }
  }
  const tipo = ver ? 'text' : 'password'

  return (
    <Dialogo
      abierto
      sinCerrar={obligatorio}
      onCerrar={onCerrar}
      titulo={obligatorio ? 'Elija su contraseña' : 'Cambiar mi contraseña'}
      descripcion={obligatorio ? 'La que recibió es temporal. Escriba una propia: solo usted la conocerá.' : `Mínimo ${MIN_CLAVE} caracteres. Solo usted la conoce.`}
      ancho="sm"
      pie={
        <>
          {obligatorio ? (
            <Boton variante="fantasma" onClick={onSalir} disabled={guardando}>Cerrar sesión</Boton>
          ) : (
            <Boton variante="secundario" onClick={onCerrar} disabled={guardando}>Cancelar</Boton>
          )}
          <Boton type="submit" form="form-cambiar-clave" cargando={guardando}>Guardar</Boton>
        </>
      }
    >
      <form id="form-cambiar-clave" onSubmit={guardar} className="flex flex-col gap-3">
        <input type="text" name="usuario" autoComplete="username" className="sr-only" tabIndex={-1} aria-hidden readOnly value="" />
        <Campo etiqueta={obligatorio ? 'Contraseña temporal' : 'Contraseña actual'}>
          <Input autoFocus type={tipo} autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} />
        </Campo>
        <Campo etiqueta="Contraseña nueva">
          <Input type={tipo} autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} />
        </Campo>
        <Campo etiqueta="Repita la contraseña nueva">
          <Input type={tipo} autoComplete="new-password" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} />
        </Campo>
        <button type="button" className="inline-flex items-center gap-1.5 self-start text-[13px] text-navy hover:underline" onClick={() => setVer((v) => !v)}>
          {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {ver ? 'Ocultar' : 'Mostrar'} contraseñas
        </button>
        {error && <div className="rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</div>}
      </form>
    </Dialogo>
  )
}

/** Muestra una sola vez la contraseña temporal que generó la base. */
export function DialogoClaveTemporal({ apodo, clave, onCerrar }: { apodo: string; clave: string; onCerrar: () => void }) {
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(clave)
      toast.success('Contraseña copiada.')
    } catch {
      toast.error('No se pudo copiar; anótela.')
    }
  }
  return (
    <Dialogo
      abierto
      onCerrar={onCerrar}
      titulo="Contraseña temporal"
      descripcion={`Para ${apodo}`}
      ancho="sm"
      pie={<Boton onClick={onCerrar}>Ya la anoté</Boton>}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 rounded-[10px] border border-line-strong bg-muted px-3 py-3">
          <span className="num flex-1 select-all text-[20px] font-bold tracking-wider">{clave}</span>
          <Boton tamano="sm" variante="secundario" onClick={() => void copiar()}><Copy /> Copiar</Boton>
        </div>
        <Aviso tono="navy">
          Entréguesela a la persona. Al ingresar, el sistema le pedirá elegir una propia. Esta pantalla no se puede volver a ver; si se pierde, genere otra.
        </Aviso>
      </div>
    </Dialogo>
  )
}
