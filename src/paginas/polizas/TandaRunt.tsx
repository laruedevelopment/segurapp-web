import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Search, Square } from 'lucide-react'
import { Boton } from '@/components/ui/button'
import { Barra } from '@/components/ui/progreso'
import { CLAVE_RUNT, consultarRunt } from '@/datos/runt'
import { CLAVE_SOAT } from '@/datos/soat'
import type { FilaSoat } from '@/datos/soatLogica'
import { CREDITOS_POR_CONSULTA, ejecutarTanda, type AvanceTanda } from './runtTandaLogica'

/** "Consultar pendientes": avisa cuánto va a gastar, consulta una por una y se puede detener. */
export default function TandaRunt({ pendientes, usadas, filtrada }: { pendientes: FilaSoat[]; usadas: number | null | undefined; filtrada?: boolean }) {
  const qc = useQueryClient()
  const [confirmando, setConfirmando] = useState(false)
  const [avance, setAvance] = useState<AvanceTanda | null>(null)
  const [corriendo, setCorriendo] = useState(false)
  const detener = useRef(false)
  // Salir de la pantalla detiene la tanda: no se gasta cupo sin que nadie la vea.
  useEffect(() => {
    detener.current = false
    return () => {
      detener.current = true
    }
  }, [])
  const n = pendientes.length

  const iniciar = async () => {
    const lista = [...pendientes]
    detener.current = false
    setConfirmando(false)
    setCorriendo(true)
    setAvance({ total: lista.length, hechas: 0, encontrados: 0, noEncontrados: 0, fallidas: 0, guardadas: 0, motivo: null })
    try {
      await ejecutarTanda(lista, (f) => consultarRunt(f.vehiculo.id, f.placa), { alAvanzar: setAvance, detener: () => detener.current })
    } finally {
      setCorriendo(false)
      void qc.invalidateQueries({ queryKey: CLAVE_RUNT })
      void qc.invalidateQueries({ queryKey: CLAVE_SOAT })
    }
  }

  const porcentaje = avance?.total ? Math.round((avance.hechas / avance.total) * 100) : 0
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto text-[13px]">
          <b>RUNT</b>
          {usadas != null && <span className="text-ink-soft"> · consultas este mes: <b className="num text-ink">{usadas}</b></span>}
          <span className="text-ink-soft"> · pendientes por consultar{filtrada ? ' en esta búsqueda' : ''}: <b className="num text-ink">{n}</b></span>
        </div>
        {corriendo ? (
          <Boton variante="secundario" tamano="sm" onClick={() => { detener.current = true }}>
            <Square /> Detener
          </Boton>
        ) : confirmando ? null : (
          <Boton tamano="sm" disabled={n === 0} onClick={() => setConfirmando(true)}>
            <Search /> Consultar pendientes
          </Boton>
        )}
      </div>
      {confirmando && !corriendo && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-[13px] text-warning-ink">
          <span className="mr-auto">
            Va a consultar <b className="num">{n}</b> {n === 1 ? 'vehículo' : 'vehículos'}: puede gastar hasta <b className="num">{n}</b> consultas (<b className="num">{n * CREDITOS_POR_CONSULTA}</b> créditos). Puede detenerla en cualquier momento.
          </span>
          <Boton tamano="sm" onClick={() => void iniciar()}>Sí, consultar</Boton>
          <Boton variante="fantasma" tamano="sm" onClick={() => setConfirmando(false)}>Cancelar</Boton>
        </div>
      )}
      {avance && (
        <div className="flex flex-col gap-1.5" role="status">
          <Barra valor={porcentaje} />
          <div className="num text-[12.5px] text-ink-soft">
            {corriendo ? 'Consultando… ' : 'Terminado: '}
            {avance.hechas} de {avance.total} · {avance.encontrados} encontrados · {avance.noEncontrados} no encontrados
            {avance.guardadas > 0 && ` · ${avance.guardadas} ya estaban`}
            {avance.fallidas > 0 && ` · ${avance.fallidas} fallaron (no gastan)`}
          </div>
          {avance.motivo && !corriendo && <div className="text-[13px] text-danger">{avance.motivo}</div>}
          {corriendo && <div className="text-[12px] text-ink-soft">Deje esta pantalla abierta: si sale, la tanda se detiene.</div>}
        </div>
      )}
    </div>
  )
}
