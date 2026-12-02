import { useState } from 'react'
import { Copy, MessageCircle, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/button'
import { AreaTexto } from '@/components/ui/campos'
import { Dialogo } from '@/components/ui/dialogo'
import { celularWhatsapp, type Remitente } from '@/datos/mensajeLogica'
import { useEmpresa } from '@/lib/empresa'
import { useSesion } from '@/lib/sesion'
import { cn } from '@/lib/utils'

/**
 * Botón "Mensaje": abre el texto ya escrito para el cliente, que se puede ajustar antes de enviarlo
 * por WhatsApp (si tiene celular) o copiarlo. No envía nada por sí solo.
 */
export default function MensajeCliente({
  cliente,
  telefono,
  redactar,
  compacto,
}: {
  cliente: string | null
  telefono: string | null
  redactar: (remitente: Remitente, ahora: Date) => string
  /** Solo el icono (para las tablas). */
  compacto?: boolean
}) {
  const empresa = useEmpresa()
  const persona = useSesion()?.usuario.nombre_usuario ?? null
  const [texto, setTexto] = useState<string | null>(null)
  const celular = celularWhatsapp(telefono)
  const nuevo = () => redactar({ persona, empresa: empresa.nombre }, new Date())

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto ?? '')
      toast.success('Mensaje copiado. Péguelo donde lo vaya a enviar.')
    } catch {
      toast.error('No se pudo copiar solo. Seleccione el texto y use Ctrl+C.')
    }
  }

  return (
    // Los clics del diálogo no deben llegar a la fila que lo contiene.
    <span className="inline-flex" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        title="Mensaje para el cliente"
        aria-label={`Mensaje para ${cliente ?? 'el cliente'}`}
        onClick={() => setTexto(nuevo())}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-line-strong text-[13px] font-semibold text-green hover:bg-muted',
          compacto ? 'size-8' : 'h-9 px-3',
        )}
      >
        <MessageCircle className="size-4" />
        {!compacto && 'Mensaje'}
      </button>
      {texto != null && (
        <Dialogo
          abierto
          ancho="lg"
          onCerrar={() => setTexto(null)}
          titulo={`Mensaje para ${cliente ?? 'el cliente'}`}
          descripcion={celular ? `WhatsApp: ${celular.slice(2)}. Puede ajustar el texto antes de enviarlo.` : `${telefono ? 'El teléfono registrado no es un celular' : 'No tiene celular registrado'}: copie el mensaje y péguelo donde lo vaya a enviar.`}
          pie={
            <>
              <Boton variante="fantasma" tamano="sm" className="mr-auto" onClick={() => setTexto(nuevo())}>
                <RotateCcw /> Volver al original
              </Boton>
              <Boton variante={celular ? 'secundario' : 'verde'} tamano="sm" onClick={() => void copiar()}>
                <Copy /> Copiar mensaje
              </Boton>
              {celular && (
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
          <AreaTexto value={texto} rows={14} aria-label="Texto del mensaje" onChange={(e) => setTexto(e.target.value)} />
        </Dialogo>
      )}
    </span>
  )
}
