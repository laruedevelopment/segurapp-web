import { useState } from 'react'
import { Link } from 'react-router'
import { Copy, MessageCircle, Pencil, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Cargando } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { AreaTexto } from '@/components/ui/campos'
import { Dialogo } from '@/components/ui/dialogo'
import { celularWhatsapp, type Remitente } from '@/datos/mensajeLogica'
import { usePlantillas } from '@/datos/plantillasMensaje'
import { PLANTILLAS_ORIGINALES, type Plantillas } from '@/datos/plantillasMensajeLogica'
import { useEmpresa } from '@/lib/empresa'
import { esAdmin, useSesion } from '@/lib/sesion'
import { cn } from '@/lib/utils'

interface Props {
  cliente: string | null
  telefono: string | null
  redactar: (remitente: Remitente, ahora: Date, plantillas: Plantillas) => string
}

/**
 * Botón "Mensaje": abre el texto ya escrito para el cliente, que se puede ajustar antes de enviarlo
 * por WhatsApp (si tiene celular) o copiarlo. No envía nada por sí solo.
 */
export default function MensajeCliente({ compacto, ...props }: Props & { /** Solo el icono (para las tablas). */ compacto?: boolean }) {
  const [abierto, setAbierto] = useState(false)
  return (
    // Los clics del diálogo no deben llegar a la fila que lo contiene.
    <span className="inline-flex" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        title="Mensaje para el cliente"
        aria-label={`Mensaje para ${props.cliente ?? 'el cliente'}`}
        onClick={() => setAbierto(true)}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-line-strong text-[13px] font-semibold text-green hover:bg-muted',
          compacto ? 'size-8' : 'h-9 px-3',
        )}
      >
        <MessageCircle className="size-4" />
        {!compacto && 'Mensaje'}
      </button>
      {abierto && <Ventana {...props} cerrar={() => setAbierto(false)} />}
    </span>
  )
}

function Ventana({ cliente, telefono, redactar, cerrar }: Props & { cerrar: () => void }) {
  const empresa = useEmpresa()
  const usuario = useSesion()?.usuario
  const plantillas = usePlantillas()
  const celular = celularWhatsapp(telefono)
  // La hora se fija al abrir; el texto sigue a la plantilla hasta que se edite a mano.
  const [ahora, setAhora] = useState(() => new Date())
  const [editado, setEditado] = useState<string | null>(null)
  // Si las plantillas guardadas no se pueden leer, salen las originales.
  const original = plantillas.isPending ? null : redactar({ persona: usuario?.nombre_usuario ?? null, empresa: empresa.nombre }, ahora, plantillas.data?.textos ?? PLANTILLAS_ORIGINALES)
  const texto = editado ?? original ?? ''

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto)
      toast.success('Mensaje copiado. Péguelo donde lo vaya a enviar.')
    } catch {
      toast.error('No se pudo copiar solo. Seleccione el texto y use Ctrl+C.')
    }
  }

  return (
    <Dialogo
      abierto
      ancho="lg"
      onCerrar={cerrar}
      titulo={`Mensaje para ${cliente ?? 'el cliente'}`}
      descripcion={celular ? `WhatsApp: ${celular.slice(2)}. Puede ajustar el texto antes de enviarlo.` : `${telefono ? 'El teléfono registrado no es un celular' : 'No tiene celular registrado'}: copie el mensaje y péguelo donde lo vaya a enviar.`}
      pie={
        <>
          <span className="mr-auto flex flex-wrap items-center gap-1">
            <Boton variante="fantasma" tamano="sm" disabled={editado == null} onClick={() => { setEditado(null); setAhora(new Date()) }}>
              <RotateCcw /> Volver al original
            </Boton>
            {esAdmin(usuario) && (
              <Link to="/mensajes" className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-semibold text-navy hover:bg-muted">
                <Pencil className="size-3.5" /> Cambiar la plantilla
              </Link>
            )}
          </span>
          <Boton variante={celular ? 'secundario' : 'verde'} tamano="sm" disabled={!texto} onClick={() => void copiar()}>
            <Copy /> Copiar mensaje
          </Boton>
          {celular && texto && (
            <a
              href={`https://wa.me/${celular}?text=${encodeURIComponent(texto)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-green px-3 text-[13px] font-semibold text-white hover:opacity-90"
            >
              <MessageCircle className="size-4" /> Enviar por WhatsApp
            </a>
          )}
        </>
      }
    >
      {original == null ? <Cargando texto="Preparando el mensaje…" /> : <AreaTexto value={texto} rows={14} aria-label="Texto del mensaje" onChange={(e) => setEditado(e.target.value)} />}
    </Dialogo>
  )
}
