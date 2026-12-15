import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import FichaRunt from '@/components/FichaRunt'
import MensajeCliente from '@/components/MensajeCliente'
import { Aviso } from '@/components/ui/basicos'
import { Boton } from '@/components/ui/button'
import { Dialogo } from '@/components/ui/dialogo'
import { mensajeSoat } from '@/datos/mensajeLogica'
import { avisoRunt } from '@/datos/runtAutomaticoLogica'
import type { FilaSoat } from '@/datos/soatLogica'
import { aFecha, fmtFecha } from '@/lib/fechas'
import { avisoReutilizado } from '@/datos/runtActualLogica'
import { RUNT_ACTUAL } from '@/lib/novedades'
import { ContextoResultadoRunt, type ConsultaHecha } from './resultadoRuntContexto'

/**
 * Deja en pantalla lo que respondió el RUNT hasta que la persona lo cierre, aunque el vehículo
 * cambie de estado y salga de la lista que estaba viendo.
 */
export default function ResultadoRunt({
  filaDe,
  urlRegistrar,
  verEnLista,
  children,
}: {
  filaDe: (placa: string) => FilaSoat | undefined
  urlRegistrar: (f: FilaSoat) => string
  verEnLista: (placa: string) => void
  children: ReactNode
}) {
  const [consulta, setConsulta] = useState<ConsultaHecha | null>(null)
  const fila = consulta ? filaDe(consulta.placa) : undefined
  const resumen = consulta ? avisoRunt(consulta.placa, { registro: consulta.registro }, new Date()) : null
  const cerrar = () => setConsulta(null)

  return (
    <ContextoResultadoRunt.Provider value={setConsulta}>
      {children}
      {consulta && (
        <Dialogo
          abierto
          ancho="lg"
          onCerrar={cerrar}
          titulo={`Resultado del RUNT · ${consulta.placa}`}
          descripcion={[fila?.vehiculo.nombreCliente, consulta.guardado ? (RUNT_ACTUAL ? avisoReutilizado(consulta.registro.consultado_en, new Date()) : 'Ya estaba consultado hace poco: no se gastó cupo.') : ''].filter(Boolean).join(' · ') || undefined}
          pie={
            <>
              <Boton
                variante="fantasma"
                tamano="sm"
                className="mr-auto"
                onClick={() => {
                  verEnLista(consulta.placa)
                  cerrar()
                }}
              >
                Ver en la lista
              </Boton>
              {fila && (
                <MensajeCliente
                  cliente={fila.vehiculo.nombreCliente}
                  telefono={fila.vehiculo.tel}
                  redactar={(r, ahora, t) => mensajeSoat({ cliente: fila.vehiculo.nombreCliente, placa: fila.placa, vence: fila.soatVence, dias: fila.dias, rtmVence: fila.rtmVence, rtmDias: fila.rtmDias }, r, ahora, t)}
                />
              )}
              {fila && fila.estado !== 'vigente' && (
                <Link to={urlRegistrar(fila)} className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:bg-muted">
                  <Plus className="size-4" /> Registrar SOAT
                </Link>
              )}
              <Boton onClick={cerrar}>Listo</Boton>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            {resumen && (
              <Aviso tono="navy">
                <b>{resumen.texto}</b>
                {resumen.detalle ? ` ${resumen.detalle}` : ''}
              </Aviso>
            )}
            {consulta.recordatorio?.id && (
              <p className="text-[13px]">
                {consulta.recordatorio.accion === 'creado' ? 'Se creó el recordatorio de SOAT' : consulta.recordatorio.accion === 'actualizado' ? 'Se actualizó la fecha del recordatorio de SOAT' : 'Ya había un registro de SOAT'}{' '}
                <Link to={`/polizas/${consulta.recordatorio.id}`} className="num font-semibold text-navy underline-offset-2 hover:underline">#{consulta.recordatorio.id}</Link>
                {consulta.recordatorio.vence ? ` · vence ${fmtFecha(aFecha(consulta.recordatorio.vence))}` : ''}. Sale en Vencimientos.
              </p>
            )}
            {consulta.registro.encontrado && <FichaRunt r={consulta.registro} />}
          </div>
        </Dialogo>
      )}
    </ContextoResultadoRunt.Provider>
  )
}
