import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Aviso, Chip } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Campo, Input, InputNumero, SelectorSimple } from '@/components/ui/campos'
import { Dialogo } from '@/components/ui/dialogo'
import { CLAVE_SARLAFT, clientesPorDocumento, editarSarlaft, guardarSarlaft } from '@/datos/sarlaft'
import { avisosSarlaft, datosParaGuardar, documentosDe, enlaceValido, esJuridica, filasDe, nombreDe, seccionesDe, type CampoSarlaft, type DatosSarlaft, type FilaSarlaft, type TablaSarlaft, type ValorDato } from '@/datos/sarlaftLogica'
import { causaAmigable } from '@/lib/errores'
import { aISO, hoy } from '@/lib/fechas'
import { normalizarAlfanumerico } from '@/lib/filtros'
import { ENLACE_PDF, SARLAFT_JURIDICA } from '@/lib/novedades'
import { useSesion } from '@/lib/sesion'
import { cn } from '@/lib/utils'

function Control({ campo, valor, onCambio }: { campo: CampoSarlaft; valor: ValorDato; onCambio: (v: ValorDato) => void }) {
  if (campo.t === 'sino') {
    return (
      <SelectorSimple
        valor={valor === true ? 'si' : valor === false ? 'no' : null}
        onCambio={(v) => onCambio(v == null ? null : v === 'si')}
        vacio="Sin marcar"
        opciones={[{ valor: 'si', etiqueta: 'Sí' }, { valor: 'no', etiqueta: 'No' }]}
      />
    )
  }
  if (campo.t === 'dinero' || campo.t === 'numero') {
    return <InputNumero valor={typeof valor === 'number' ? valor : null} onCambio={onCambio} maxDecimales={0} permitirNegativos={campo.c === 'patrimonio'} prefijo={campo.t === 'dinero' ? '$' : undefined} />
  }
  return <Input type={campo.t === 'fecha' ? 'date' : 'text'} maxLength={200} value={String(valor ?? '')} onChange={(e) => onCambio(e.target.value)} />
}

/** Un cuadro de varias filas: se corrige, se quita o se agrega fila por fila. */
function Tabla({ tabla, filas, dudosa, onCambio }: { tabla: TablaSarlaft; filas: FilaSarlaft[]; dudosa: boolean; onCambio: (f: FilaSarlaft[]) => void }) {
  return (
    <div className={cn('flex flex-col gap-2', dudosa && 'rounded-lg ring-2 ring-warning')}>
      {filas.map((f, i) => (
        <div key={i} className="grid gap-3 rounded-lg border border-line-strong p-3 sm:grid-cols-3">
          {tabla.columnas.map((c) => (
            <Campo key={c.c} etiqueta={c.e}>
              <Input maxLength={100} value={f[c.c] ?? ''} onChange={(e) => onCambio(filas.map((x, j) => (j === i ? { ...x, [c.c]: e.target.value } : x)))} />
            </Campo>
          ))}
          <Boton tamano="sm" variante="fantasma" className="self-end justify-self-start" onClick={() => onCambio(filas.filter((_, j) => j !== i))}>Quitar fila</Boton>
        </div>
      ))}
      {filas.length < 8 && (
        <Boton tamano="sm" variante="fantasma" className="self-start" onClick={() => onCambio([...filas, {}])}>
          Agregar a: {tabla.e.toLocaleLowerCase('es')}
        </Boton>
      )}
    </div>
  )
}

/** Lo que leyó la IA (o un formulario vacío, o uno ya guardado), para corregirlo antes de guardar. */
export default function RevisarSarlaft({ lectura, onCerrar, edicionId }: { lectura: Record<string, unknown>; onCerrar: () => void; /** Si viene, se corrige ese formulario en lugar de crear uno. */ edicionId?: number }) {
  const qc = useQueryClient()
  const usuarioId = useSesion()?.usuario.id
  const [datos, setDatos] = useState<DatosSarlaft>(() => lectura as DatosSarlaft)
  const [fecha, setFecha] = useState(() => String(lectura.fecha_diligenciamiento ?? ''))
  const [aseguradora, setAseguradora] = useState(() => String(lectura.aseguradora ?? ''))
  const [enlace, setEnlace] = useState('')
  const manual = edicionId == null && lectura.manual === true
  const dudosos = new Set(Array.isArray(lectura.campos_dudosos) ? (lectura.campos_dudosos as string[]) : [])
  const doc = normalizarAlfanumerico(String(datos.numero_documento ?? ''))
  const nombre = nombreDe(datos)
  const cliente = useQuery({ queryKey: [...CLAVE_SARLAFT, 'cliente', ...documentosDe(doc, datos)], queryFn: () => clientesPorDocumento(documentosDe(doc, datos)), enabled: doc.length >= 3 })
  const avisos = avisosSarlaft(datos)

  const falta =
    doc.length < 3 || doc.length > 20 ? 'el número de documento'
    : nombre.length < 2 ? 'el nombre'
    : !fecha ? 'la fecha del formulario'
    : fecha > aISO(hoy())! ? 'una fecha que no sea futura'
    : !enlaceValido(enlace) ? 'un enlace que empiece por https://'
    : null

  const guardar = useMutation({
    mutationFn: () =>
      edicionId != null
        ? editarSarlaft({
            id: edicionId,
            nombre: nombre.slice(0, 200),
            tipo_documento: String(datos.tipo_documento ?? '') || null,
            fecha,
            aseguradora: aseguradora.trim().slice(0, 120) || null,
            datos: datosParaGuardar(datos),
          })
        : guardarSarlaft({
        doc_norm: doc,
        tipo_documento: String(datos.tipo_documento ?? '') || null,
        nombre: nombre.slice(0, 200),
        fecha_diligenciamiento: fecha,
        aseguradora: aseguradora.trim().slice(0, 120) || null,
        datos: datosParaGuardar(datos),
        enlace: enlace.trim() || null,
        usuario_id: usuarioId!,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: CLAVE_SARLAFT })
      toast.success(edicionId != null ? 'Cambios guardados.' : 'SARLAFT guardado.')
      onCerrar()
    },
    onError: (e) => toast.error(causaAmigable(e, 'No se pudo guardar')),
  })

  return (
    <Dialogo
      abierto
      ancho="xl"
      onCerrar={onCerrar}
      titulo={edicionId != null ? 'Editar el formulario' : manual ? 'Nuevo formulario SARLAFT' : 'Revise los datos antes de guardar'}
      descripcion={
        edicionId != null
          ? 'Corrija lo que haga falta. Queda guardada una copia de lo anterior.'
          : manual
            ? 'Llene lo que tenga: solo el documento, el nombre y la fecha son obligatorios.'
            : 'Compare con el documento: la lectura puede equivocarse, sobre todo en letra a mano. El archivo no se guarda.'
      }
      pie={
        <>
          {falta && <span className="mr-auto self-center text-[13px] text-danger">Falta {falta}.</span>}
          <Boton variante="fantasma" onClick={onCerrar}>Cancelar</Boton>
          <Boton cargando={guardar.isPending} disabled={!!falta} onClick={() => guardar.mutate()}>{edicionId != null ? 'Guardar cambios' : 'Guardar'}</Boton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {doc.length >= 3 && cliente.data && (
          <Aviso tono={cliente.data.length ? 'verde' : 'navy'}>
            {cliente.data.length
              ? `Se relaciona con el cliente ${cliente.data[0].nombre_cliente}.`
              : 'No hay un cliente con este documento. Se puede guardar: quedará relacionado cuando lo cree.'}
          </Aviso>
        )}
        {avisos.length > 0 && (
          <Aviso>
            <ul className="list-disc pl-4">{avisos.map((a) => <li key={a}>{a}</li>)}</ul>
          </Aviso>
        )}
        {manual && SARLAFT_JURIDICA && (
          <div className="flex gap-2" role="group" aria-label="Tipo de formulario">
            <Chip activo={!esJuridica(datos)} onClick={() => setDatos((d) => ({ ...d, tipo_persona: null, tipo_documento: null }))}>Persona natural</Chip>
            <Chip activo={esJuridica(datos)} onClick={() => setDatos((d) => ({ ...d, tipo_persona: 'juridica', tipo_documento: 'NIT' }))}>Persona jurídica (empresa)</Chip>
          </div>
        )}
        {dudosos.size > 0 && <p className="text-[13px] text-ink-soft">Los campos con borde naranja se leyeron con duda.</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo etiqueta="Fecha del formulario" obligatorio className={cn(dudosos.has('fecha_diligenciamiento') && 'rounded-lg ring-2 ring-warning')}>
            <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Campo>
          <Campo etiqueta="Aseguradora" ayuda="Vacío si es el formato general">
            <Input maxLength={120} value={aseguradora} onChange={(e) => setAseguradora(e.target.value)} />
          </Campo>
          {ENLACE_PDF && edicionId == null && (
            <Campo etiqueta="Enlace al PDF (opcional)" ayuda="Dónde quedó guardado, por ejemplo en Drive">
              <Input type="url" placeholder="https://" value={enlace} onChange={(e) => setEnlace(e.target.value)} />
            </Campo>
          )}
        </div>
        {seccionesDe(datos).map((s) => (
          <fieldset key={s.titulo} className="flex flex-col gap-2">
            <legend className="mb-1 text-[14px] font-bold">{s.titulo}</legend>
            {s.campos.length > 0 && <div className="grid gap-3 sm:grid-cols-3">
              {s.campos.map((c) => (
                <Campo key={c.c} etiqueta={c.e} className={cn(dudosos.has(c.c) && 'rounded-lg ring-2 ring-warning')}>
                  <Control campo={c} valor={(datos[c.c] ?? null) as ValorDato} onCambio={(v) => setDatos((d) => ({ ...d, [c.c]: v }))} />
                </Campo>
              ))}
            </div>}
            {s.tablas?.map((t) => (
              <Tabla key={t.c} tabla={t} filas={filasDe(datos, t.c)} dudosa={dudosos.has(t.c)} onCambio={(f) => setDatos((d) => ({ ...d, [t.c]: f }))} />
            ))}
          </fieldset>
        ))}
      </div>
    </Dialogo>
  )
}
