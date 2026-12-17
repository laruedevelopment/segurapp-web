import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, Pencil, RotateCcw, UserRoundSearch } from 'lucide-react'
import { toast } from 'sonner'
import { Boton } from '@/components/ui/button'
import { Input, SelectorSimple } from '@/components/ui/campos'
import { CargaEstimada } from '@/components/ui/progreso'
import { CLAVE_RUNT, consultarRunt, type VehiculoRunt } from '@/datos/runt'
import { marcarDescarte } from '@/datos/runtGestion'
import { MOTIVOS, type GestionRunt as Gestion, type Motivo } from '@/datos/runtGestionLogica'
import { CLAVE_SOAT } from '@/datos/soat'
import { CLAVE_VENCIMIENTOS } from '@/datos/vencimientos'
import type { FilaSoat } from '@/datos/soatLogica'
import { causaAmigable } from '@/lib/errores'
import { useMostrarResultadoRunt } from './resultadoRuntContexto'
import { TEXTOS_RUNT, TEXTOS_SEGUIMIENTO } from '@/lib/novedades'
import { aFecha, fmtFecha } from '@/lib/fechas'
import { useSesion } from '@/lib/sesion'

const TIPOS = ['CC', 'NIT', 'CE', 'PPT', 'PA', 'TI'].map((t) => ({ valor: t, etiqueta: t }))
const OPCIONES_MOTIVO = (Object.keys(MOTIVOS) as Motivo[]).map((m) => ({ valor: m, etiqueta: MOTIVOS[m] }))

/** Qué hacer con un vehículo: consultarlo con el documento de otro propietario, descartarlo o restaurarlo. */
export default function GestionRunt({ f, ficha, gestion, puedeConsultar = true }: { f: FilaSoat; ficha: VehiculoRunt | undefined; gestion: Gestion | undefined; puedeConsultar?: boolean }) {
  const qc = useQueryClient()
  const mostrar = useMostrarResultadoRunt()
  const usuarioId = useSesion()?.usuario.id
  const [abierto, setAbierto] = useState<'propietario' | 'descartar' | null>(null)
  const [tipo, setTipo] = useState('CC')
  const [numero, setNumero] = useState('')
  const [motivo, setMotivo] = useState<Motivo | null>(null)
  const [nota, setNota] = useState('')
  const clienteId = f.vehiculo.clienteId

  const refrescar = () => {
    void qc.invalidateQueries({ queryKey: CLAVE_RUNT })
    void qc.invalidateQueries({ queryKey: CLAVE_SOAT })
    void qc.invalidateQueries({ queryKey: CLAVE_VENCIMIENTOS })
  }
  const consulta = useMutation({
    mutationFn: () => consultarRunt(f.vehiculo.id, f.placa, { tipo, numero: numero.trim() }),
    onSuccess: ({ registro, guardado, recordatorio }) => {
      if (registro.encontrado) {
        toast.success('Encontrado con ese documento. Quedó guardado para las próximas consultas.')
        setAbierto(null)
        mostrar?.({ placa: f.placa, registro, guardado, recordatorio })
      } else toast.warning('El RUNT tampoco lo encontró con ese documento.')
      refrescar()
    },
    onError: (e) => {
      toast.error(causaAmigable(e, 'No se pudo consultar el RUNT'))
      void qc.invalidateQueries({ queryKey: CLAVE_RUNT })
    },
  })
  const descarte = useMutation({
    mutationFn: (descartado: boolean) =>
      marcarDescarte({ placa: f.placa, clienteId: clienteId!, descartado, motivo: descartado ? motivo : null, nota: descartado ? nota.trim() || null : null, usuarioId: usuarioId! }),
    onSuccess: (_r, descartado) => {
      toast.success(descartado ? `${f.placa} descartado. Lo puede restaurar en "Descartados".` : `${f.placa} volvió a la lista.`)
      setAbierto(null)
      refrescar()
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo guardar')),
  })

  if (clienteId == null || usuarioId == null) return null

  if (gestion?.descartado) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-2.5 text-[13px]">
        <span className="mr-auto">
          <b>Descartado</b> el {fmtFecha(aFecha(gestion.fecha))}: {gestion.motivo ? MOTIVOS[gestion.motivo] : 'sin motivo'}
          {gestion.nota ? ` · ${gestion.nota}` : ''}
        </span>
        <Boton variante="secundario" tamano="sm" cargando={descarte.isPending} onClick={() => descarte.mutate(false)}>
          <RotateCcw /> Restaurar
        </Boton>
      </div>
    )
  }

  const noEsta = ficha?.encontrado === false
  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-line pt-2.5">
      {noEsta && (
        <p className="text-[12.5px] text-warning-ink">
          El RUNT no lo encontró con el documento usado. Revise si cambió de propietario, si está a nombre de otra persona (leasing, familiar) o si la placa quedó mal escrita.
        </p>
      )}
      {gestion?.documento && (
        <p className="text-[12.5px] text-ink-soft">
          Se consulta con el documento de otro propietario: <b className="num text-ink">{gestion.tipo_documento} {gestion.documento}</b>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {noEsta && (
          <>
            {puedeConsultar && (
              <Boton variante="secundario" tamano="sm" aria-expanded={abierto === 'propietario'} onClick={() => setAbierto((a) => (a === 'propietario' ? null : 'propietario'))}>
                <UserRoundSearch /> Es de otro propietario
              </Boton>
            )}
            <Link to={`/polizas/${f.vehiculo.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-semibold text-navy hover:bg-muted [&_svg]:size-3.5">
              <Pencil /> {TEXTOS_RUNT ? 'Corregir registro' : 'Corregir póliza'}
            </Link>
          </>
        )}
        <Boton variante="fantasma" tamano="sm" className={TEXTOS_SEGUIMIENTO ? 'ml-auto' : undefined} aria-expanded={abierto === 'descartar'} onClick={() => setAbierto((a) => (a === 'descartar' ? null : 'descartar'))}>
          <Ban /> {TEXTOS_SEGUIMIENTO ? 'Descartar recordatorio' : 'Descartar'}
        </Boton>
      </div>
      {abierto === 'propietario' && noEsta && puedeConsultar && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (numero.trim() && !consulta.isPending) consulta.mutate()
          }}
        >
          <SelectorSimple valor={tipo} onCambio={(v) => setTipo(v ?? 'CC')} opciones={TIPOS} className="h-8 w-24" />
          <Input className="h-8 w-60" placeholder="Documento del propietario" aria-label="Documento del propietario" value={numero} onChange={(e) => setNumero(e.target.value)} />
          <Boton type="submit" tamano="sm" cargando={consulta.isPending} disabled={!numero.trim()}>Consultar (gasta 1)</Boton>
        </form>
      )}
      {consulta.isPending && <CargaEstimada titulo={`Consultando ${f.placa} en el RUNT…`} esperado={20} />}
      {abierto === 'descartar' && (
        <div className="flex flex-wrap items-center gap-2">
          <SelectorSimple valor={motivo} onCambio={setMotivo} opciones={OPCIONES_MOTIVO} vacio="¿Por qué se descarta?" className="h-8 w-72" />
          <Input className="h-8 min-w-40 flex-1" placeholder="Nota (opcional)" maxLength={300} aria-label="Nota" value={nota} onChange={(e) => setNota(e.target.value)} />
          <Boton tamano="sm" cargando={descarte.isPending} disabled={!motivo} onClick={() => descarte.mutate(true)}>Descartar</Boton>
        </div>
      )}
    </div>
  )
}
