import { useState } from 'react'
import { Info, Plus } from 'lucide-react'
import { NOMBRES_VARIABLE, VARIABLES, type Variable } from '@/datos/plantillasMensajeLogica'

const LISTA = Object.keys(VARIABLES) as Variable[]

type Ejemplo = { valor: string; nota: string }

function TextoEjemplo({ e }: { e: Ejemplo }) {
  if (!e.valor) return <span className="text-ink-soft">En este tipo de mensaje queda vacío.</span>
  return (
    <>
      <span className="text-ink-soft">Ejemplo{e.nota ? ` (${e.nota})` : ''}: </span>
      <b>“{e.valor}”</b>
    </>
  )
}

/**
 * Los datos que se pueden insertar en un mensaje, explicados: al pasar el mouse (o con clic derecho)
 * se ve para qué sirve cada uno y un ejemplo; con clic se inserta. La guía completa sirve en celular.
 */
export default function GuiaVariables({ insertar, ejemploDe }: { insertar: (v: Variable) => void; ejemploDe: (v: Variable) => Ejemplo }) {
  const [vista, setVista] = useState<Variable | null>(null)
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[12.5px] text-ink-soft">
        Las palabras entre llaves se cambian solas por los datos de cada cliente. <b className="text-ink">Pase el mouse</b> por una para ver qué hace y <b className="text-ink">haga clic</b> para ponerla donde está el cursor.
      </div>
      <div className="flex flex-wrap gap-1.5">
        {LISTA.map((v) => (
          <button
            key={v}
            type="button"
            aria-describedby="ayuda-variable"
            aria-label={`Insertar ${NOMBRES_VARIABLE[v]}`}
            onMouseEnter={() => setVista(v)}
            onFocus={() => setVista(v)}
            onContextMenu={(e) => {
              e.preventDefault()
              setVista(v)
            }}
            onClick={() => {
              setVista(v)
              insertar(v)
            }}
            className="rounded-full border border-line-strong px-2.5 py-1 text-[12px] font-semibold text-navy hover:bg-muted"
          >
            {`{${v}}`}
          </button>
        ))}
      </div>
      {/* Alto fijo mínimo para que la pantalla no salte al pasar de uno a otro. */}
      <div id="ayuda-variable" role="status" className="flex min-h-24 gap-2 rounded-xl bg-navy-soft p-3 text-[13px]">
        <Info className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden="true" />
        {vista ? (
          <div className="min-w-0">
            <div className="font-semibold text-navy-dark">
              {NOMBRES_VARIABLE[vista]} <span className="num font-normal">{`{${vista}}`}</span>
            </div>
            <div>{VARIABLES[vista]}</div>
            <div className="mt-1">
              <TextoEjemplo e={ejemploDe(vista)} />
            </div>
          </div>
        ) : (
          <div className="self-center">Aquí aparece la explicación y un ejemplo del dato que señale.</div>
        )}
      </div>
      <details className="rounded-xl border border-line">
        <summary className="cursor-pointer px-3 py-2 text-[13px] font-semibold text-navy">Ver la guía de todos los datos</summary>
        <ul className="max-h-80 divide-y divide-line overflow-y-auto border-t border-line">
          {LISTA.map((v) => (
            <li key={v} className="flex items-start gap-2 px-3 py-2 text-[12.5px]">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">
                  {NOMBRES_VARIABLE[v]} <span className="num font-normal text-ink-soft">{`{${v}}`}</span>
                </div>
                <div className="text-ink-soft">{VARIABLES[v]}</div>
                <div>
                  <TextoEjemplo e={ejemploDe(v)} />
                </div>
              </div>
              <button type="button" onClick={() => insertar(v)} aria-label={`Agregar ${NOMBRES_VARIABLE[v]} al mensaje`} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-line-strong px-2 font-semibold text-navy hover:bg-muted">
                <Plus className="size-3.5" /> Insertar
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
