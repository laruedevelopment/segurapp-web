import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, RefreshCw, Trash2 } from 'lucide-react'
import { Contenido, EncabezadoPagina } from '@/components/layout/AppShell'
import { Cargando, Etiqueta, MensajeError, Tarjeta, Vacio } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { MAX_SELECCION, plural } from '@/datos/eliminacionLogica'
import { CLAVE_SOAT } from '@/datos/soat'
import { CLAVE_SOAT_REPETIDOS, listarSoatRepetidos } from '@/datos/soatRepetidos'
import { sobrantesSiSeDeja, type GrupoSoat, type RegistroSoat } from '@/datos/soatRepetidosLogica'
import { CLAVE_VENCIMIENTOS } from '@/datos/vencimientos'
import { causaAmigable } from '@/lib/errores'
import { aFecha, fmtFecha } from '@/lib/fechas'
import { fmtDinero } from '@/lib/numeros'
import DialogoEliminar from './DialogoEliminar'

const aEliminar = (r: RegistroSoat) => ({ id: r.id, nro_poliza: r.nro, nombre_cliente: r.nombreCliente, nombre_aseg: r.nombreAseg, prima_poliza: r.prima })

function Grupo({ g, pedir }: { g: GrupoSoat; pedir: (registros: RegistroSoat[]) => void }) {
  const [dejar, setDejar] = useState(g.registros[0].id)
  const sobran = sobrantesSiSeDeja(g, dejar)
  return (
    <Tarjeta className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="num rounded-md bg-[#f6d33a] px-2 py-0.5 text-[15px] font-bold tracking-wider text-black">{g.placa}</span>
        <span className="text-[13px]">vence el <b className="num">{fmtFecha(aFecha(g.vence))}</b></span>
        <Etiqueta tono="navy">{g.registros.length} registros</Etiqueta>
        {!g.mismoCliente && <Etiqueta tono="alerta">clientes distintos: revise de quién es hoy</Etiqueta>}
        <Boton variante="secundario" tamano="sm" className="ml-auto" disabled={sobran.length === 0} onClick={() => pedir(g.registros.filter((r) => sobran.includes(r.id)))}>
          <Trash2 /> Eliminar {plural(sobran.length, 'sobrante', 'sobrantes')}
        </Boton>
      </div>
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {g.registros.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-[13px]">
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 font-semibold">
              <input type="radio" name={g.clave} className="size-4 accent-navy" checked={dejar === r.id} onChange={() => setDejar(r.id)} />
              {dejar === r.id ? 'Se deja' : 'Dejar este'}
            </label>
            <Link to={`/polizas/${r.id}`} className="num font-semibold text-navy underline-offset-2 hover:underline">#{r.id}</Link>
            <span className="min-w-52 flex-1 font-medium">{r.nombreCliente ?? '—'}</span>
            <span className="text-ink-soft">
              {[r.producto, r.nro ? `No. ${r.nro}` : 'sin número', r.prima > 0 ? fmtDinero(r.prima) : '', r.asesor].filter(Boolean).join(' · ')}
              {r.creado ? ` · registrado el ${fmtFecha(aFecha(r.creado))}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </Tarjeta>
  )
}

/** Recordatorios de SOAT repetidos (misma placa y vencimiento): se escoge cuál queda y se piden eliminar los demás. */
export default function SoatRepetidos() {
  const qc = useQueryClient()
  const consulta = useQuery({ queryKey: CLAVE_SOAT_REPETIDOS, queryFn: listarSoatRepetidos, refetchOnMount: 'always' })
  const [elegidos, setElegidos] = useState<RegistroSoat[]>([])
  const grupos = consulta.data ?? []
  // En bloque solo los grupos sin duda: un mismo cliente.
  const claros = grupos.filter((g) => g.mismoCliente).flatMap((g) => g.registros.filter((r) => g.sobrantes.includes(r.id)))

  return (
    <div className="flex h-full flex-col">
      <EncabezadoPagina
        titulo="SOAT repetidos"
        subtitulo="La misma placa con el mismo vencimiento registrada varias veces"
        volver="/polizas/soat"
        acciones={
          <Boton variante="fantasma" tamano="icono" title="Recargar" onClick={() => void consulta.refetch()} disabled={consulta.isFetching}>
            <RefreshCw className={consulta.isFetching ? 'animate-spin' : ''} />
          </Boton>
        }
      />
      <Contenido className="flex max-w-6xl flex-col gap-3">
        {consulta.isError && !consulta.data ? (
          <MensajeError error={causaAmigable(consulta.error, 'No se pudieron revisar los SOAT')} />
        ) : consulta.isPending ? (
          <Cargando texto="Buscando SOAT repetidos…" />
        ) : grupos.length === 0 ? (
          <Vacio icono={<CheckCircle2 className="text-green" />} titulo="No hay SOAT repetidos." />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3">
              <p className="mr-auto max-w-3xl text-[13px] text-ink-soft">
                <b className="text-ink">{plural(grupos.length, 'placa repetida', 'placas repetidas')}.</b> Nada se borra de una vez: lo que pida eliminar queda en
                "Eliminaciones por autorizar". Los registros con número o prima (SOAT vendidos) no se proponen.
              </p>
              {claros.length > 0 && (
                <Boton tamano="sm" onClick={() => setElegidos(claros.slice(0, MAX_SELECCION))}>
                  <Trash2 /> Eliminar {plural(Math.min(claros.length, MAX_SELECCION), 'sobrante', 'sobrantes')} del mismo cliente
                </Boton>
              )}
            </div>
            {grupos.map((g) => <Grupo key={g.clave} g={g} pedir={setElegidos} />)}
          </>
        )}
      </Contenido>
      <DialogoEliminar
        abierto={elegidos.length > 0}
        polizas={elegidos.map(aEliminar)}
        onCerrar={() => setElegidos([])}
        onHecho={() => {
          setElegidos([])
          void consulta.refetch()
          void qc.invalidateQueries({ queryKey: CLAVE_SOAT })
          void qc.invalidateQueries({ queryKey: CLAVE_VENCIMIENTOS })
        }}
      />
    </div>
  )
}
