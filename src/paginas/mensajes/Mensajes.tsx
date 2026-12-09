import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Aviso, Cargando, Chip, Tarjeta } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { AreaTexto } from '@/components/ui/campos'
import { useConfirmar } from '@/components/ui/dialogo'
import { mensajeRtm, mensajeSeguro, mensajeSoat } from '@/datos/mensajeLogica'
import { CLAVE_PLANTILLAS, guardarPlantilla, restaurarPlantilla, usePlantillas } from '@/datos/plantillasMensaje'
import { MAXIMO_PLANTILLA, NOMBRES_PLANTILLA, PLANTILLAS_ORIGINALES, VARIABLES, variablesDesconocidas, type ClavePlantilla, type Plantillas, type Variable } from '@/datos/plantillasMensajeLogica'
import { useEmpresa } from '@/lib/empresa'
import { MENU_Y_GUIA, RTM_EDITABLE, SOAT_RTM } from '@/lib/novedades'
import GuiaVariables from './GuiaVariables'
import { causaAmigable } from '@/lib/errores'
import { useSesion } from '@/lib/sesion'

const CLAVES = (Object.keys(NOMBRES_PLANTILLA) as ClavePlantilla[]).filter((k) => RTM_EDITABLE || !k.startsWith('rtm'))
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Cómo quedaría el mensaje con un cliente de ejemplo (en seguros: de hogar o de vehículo). */
function ejemplo(clave: ClavePlantilla, texto: string, persona: string | null, empresa: string, deVehiculo = false) {
  const ahora = new Date()
  const dias = clave.endsWith('vencido') ? -12 : 20
  const vence = iso(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + dias))
  const plantillas: Plantillas = { ...PLANTILLAS_ORIGINALES, [clave]: texto }
  const remitente = { persona, empresa }
  if (clave.startsWith('soat')) {
    const conFecha = clave !== 'soat_sin_fecha'
    const rtm = iso(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 90))
    return mensajeSoat({ cliente: 'MARÍA FERNANDA GÓMEZ', placa: 'ABC123', vence: conFecha ? vence : null, dias: conFecha ? dias : null, ...(SOAT_RTM ? { rtmVence: rtm, rtmDias: 90 } : {}) }, remitente, ahora, plantillas)
  }
  if (clave.startsWith('rtm')) return mensajeRtm({ cliente: 'MARÍA FERNANDA GÓMEZ', placa: 'ABC123', vence, dias }, remitente, ahora, plantillas)
  const tipo = deVehiculo ? { ramo: 'LIVIANOS', producto: 'AUTOMOVILES', bien: 'ABC123' } : { ramo: 'HOGAR', producto: 'HOGAR', bien: 'CALLE 10 # 20-30' }
  return mensajeSeguro({ cliente: 'MARÍA FERNANDA GÓMEZ', ...tipo, aseguradora: 'ASEGURADORA DE EJEMPLO', nroPoliza: '123456-0', vence, dias }, remitente, ahora, plantillas)
}

/** Los textos que se escriben a los clientes. El cambio vale para todos los usuarios. */
export default function Mensajes() {
  const qc = useQueryClient()
  const confirmar = useConfirmar()
  const usuario = useSesion()?.usuario
  const empresa = useEmpresa()
  const consulta = usePlantillas()
  const [clave, setClave] = useState<ClavePlantilla>('soat_por_vencer')
  /** Lo escrito sin guardar, por plantilla: cambiar de pestaña no lo pierde. */
  const [borradores, setBorradores] = useState<Partial<Plantillas>>({})
  const area = useRef<HTMLTextAreaElement>(null)

  const guardadoDe = (k: ClavePlantilla) => consulta.data?.textos[k] ?? PLANTILLAS_ORIGINALES[k]
  const texto = borradores[clave] ?? guardadoDe(clave)
  const cambiado = texto !== guardadoDe(clave)
  const esPropia = !!consulta.data?.propias.includes(clave)
  const malas = variablesDesconocidas(texto)
  const escribir = (t: string) => setBorradores((b) => ({ ...b, [clave]: t }))
  const olvidar = (k: ClavePlantilla) => setBorradores((b) => ({ ...b, [k]: undefined }))

  const insertar = (v: Variable) => {
    const a = area.current
    const desde = a?.selectionStart ?? texto.length
    const hasta = a?.selectionEnd ?? desde
    escribir(`${texto.slice(0, desde)}{${v}}${texto.slice(hasta)}`)
    requestAnimationFrame(() => {
      a?.focus()
      a?.setSelectionRange(desde + v.length + 2, desde + v.length + 2)
    })
  }

  const alTerminar = async (k: ClavePlantilla, aviso: string) => {
    await qc.invalidateQueries({ queryKey: CLAVE_PLANTILLAS })
    olvidar(k)
    toast.success(aviso)
  }
  const guardar = useMutation({
    mutationFn: (d: { clave: ClavePlantilla; texto: string }) => guardarPlantilla(d.clave, d.texto, usuario!.id),
    onSuccess: (_r, d) => alTerminar(d.clave, 'Plantilla guardada. Ya la ven todos los usuarios.'),
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo guardar')),
  })
  const restaurar = useMutation({
    mutationFn: restaurarPlantilla,
    onSuccess: (_r, k) => alTerminar(k, 'Se volvió al texto original.'),
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo restaurar')),
  })

  return (
    <div className="flex h-full flex-col">
      <EncabezadoPagina titulo="Mensajes" subtitulo={`El texto que aparece al escribirle a un cliente sobre su SOAT${RTM_EDITABLE ? ', su técnico-mecánica' : ''} o su seguro`} volver="/" />
      <Contenido className="flex max-w-5xl flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {CLAVES.map((k) => (
            <Chip key={k} activo={clave === k} onClick={() => setClave(k)}>
              {NOMBRES_PLANTILLA[k]}
              {borradores[k] != null && borradores[k] !== guardadoDe(k) ? ' (sin guardar)' : ''}
            </Chip>
          ))}
        </div>
        {consulta.isError && <Aviso tono="navy">No se pudieron leer las plantillas guardadas (revise que la migración plantillas_mensaje esté aplicada). Se muestran las originales y no se podrá guardar.</Aviso>}
        {consulta.isPending ? (
          <Cargando texto="Cargando las plantillas…" />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            <Tarjeta className="flex flex-col gap-3 p-4">
              <div className="text-[13px] font-semibold">Texto {esPropia ? '(cambiado por la agencia)' : '(original)'}</div>
              <AreaTexto ref={area} value={texto} rows={16} maxLength={MAXIMO_PLANTILLA} aria-label="Texto de la plantilla" onChange={(e) => escribir(e.target.value)} />
              {MENU_Y_GUIA ? (
                <GuiaVariables
                  insertar={insertar}
                  ejemploDe={(v) => {
                    const valor = ejemplo(clave, `{${v}}`, usuario?.nombre_usuario ?? null, empresa.nombre)
                    if (valor || !clave.startsWith('seguro')) return { valor, nota: '' }
                    return { valor: ejemplo(clave, `{${v}}`, usuario?.nombre_usuario ?? null, empresa.nombre, true), nota: 'en un seguro de vehículo' }
                  }}
                />
              ) : (
                <div>
                  <div className="mb-1 text-[12px] text-ink-soft">Pulse un dato para insertarlo donde está el cursor. A cada cliente le saldrá el suyo.</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(VARIABLES) as Variable[]).map((v) => (
                      <button key={v} type="button" title={VARIABLES[v]} onClick={() => insertar(v)} className="rounded-full border border-line-strong px-2.5 py-1 text-[12px] font-semibold text-navy hover:bg-muted">
                        {`{${v}}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {malas.length > 0 && <div className="text-[13px] text-danger">Estos datos no existen y saldrían tal cual: {malas.map((m) => `{${m}}`).join(', ')}.</div>}
              <div className="flex flex-wrap gap-2">
                <Boton cargando={guardar.isPending} disabled={!cambiado || !texto.trim() || malas.length > 0 || consulta.isError} onClick={() => guardar.mutate({ clave, texto: texto.trim() })}>
                  <Save /> Guardar
                </Boton>
                {cambiado && <Boton variante="fantasma" onClick={() => olvidar(clave)}>Descartar cambios</Boton>}
                {esPropia && (
                  <Boton
                    variante="fantasma"
                    className="ml-auto"
                    cargando={restaurar.isPending}
                    onClick={async () => {
                      if (await confirmar({ titulo: '¿Volver al texto original?', mensaje: 'Se pierde el texto que escribió la agencia para este mensaje.', confirmar: 'Volver al original' })) restaurar.mutate(clave)
                    }}
                  >
                    <RotateCcw /> Volver al original
                  </Boton>
                )}
              </div>
            </Tarjeta>
            <Tarjeta className="flex flex-col gap-2 self-start p-4">
              <div className="text-[13px] font-semibold">Así le llegaría a un cliente de ejemplo</div>
              <div className="whitespace-pre-wrap rounded-xl bg-green-soft p-3 text-[14px] leading-relaxed">{ejemplo(clave, texto, usuario?.nombre_usuario ?? null, empresa.nombre)}</div>
              <div className="text-[12px] text-ink-soft">Si a un cliente le falta un dato (por ejemplo el número de póliza), el renglón que lo usa no aparece.</div>
            </Tarjeta>
          </div>
        )}
      </Contenido>
    </div>
  )
}
