import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { Vencimiento } from '@/datos/vencimientos'
import { claveVencimiento } from '@/datos/rtmVencimientosLogica'
import { textoDias } from '@/datos/vencimientosLogica'
import { aFecha, fmtFecha, hoy } from '@/lib/fechas'
import { fmtDinero } from '@/lib/numeros'

const CSS = `
#impresion { display: none; }
@media print {
  @page { size: landscape; margin: 9mm; }
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body > *:not(#impresion) { display: none !important; }
  #impresion { display: block; color: #000; font-size: 8.5pt; }
  #impresion h1 { font-size: 13pt; margin: 0 0 2px; }
  #impresion p { margin: 0 0 6px; }
  #impresion table { width: 100%; border-collapse: collapse; }
  #impresion thead { display: table-header-group; }
  #impresion tr { break-inside: avoid; }
  #impresion th, #impresion td { border: 1px solid #999; padding: 2px 4px; text-align: left; vertical-align: top; }
  #impresion th { background: #eee !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #impresion .d { text-align: right; white-space: nowrap; }
  #impresion .n { white-space: nowrap; }
  #impresion .chulo { width: 18px; }
  #impresion .chulo span { display: block; width: 11px; height: 11px; border: 1.4px solid #000; margin: 1px auto; }
}
`

/**
 * Hoja para imprimir la lista de vencimientos (horizontal), con una casilla en cada fila para
 * chulear a mano. Solo se ve en la impresión: al montarse abre el cuadro de imprimir.
 */
export default function ImprimirVencimientos({ filas, detalle, alTerminar }: { filas: Vencimiento[]; detalle: string; alTerminar: () => void }) {
  useEffect(() => {
    window.addEventListener('afterprint', alTerminar, { once: true })
    const t = setTimeout(() => window.print(), 60)
    return () => {
      clearTimeout(t)
      window.removeEventListener('afterprint', alTerminar)
    }
  }, [alTerminar])
  const prima = filas.reduce((s, f) => s + f.prima, 0)
  return createPortal(
    <div id="impresion">
      <style>{CSS}</style>
      <h1>Vencimientos</h1>
      <p>
        {detalle} · {filas.length} {filas.length === 1 ? 'póliza' : 'pólizas'} · Prima {fmtDinero(prima)} · Impreso el {fmtFecha(hoy())}
      </p>
      <table>
        <thead>
          <tr>
            <th className="chulo">✓</th>
            {['Vence', 'F. Venc.', 'Cliente', 'Bien asegurado', 'Código', 'Nro. póliza', 'Aseguradora', 'Ramo', 'Producto', 'Prima', 'Valor póliza', 'Asesor'].map((t) => <th key={t}>{t}</th>)}
          </tr>
        </thead>
        <tbody>
          {filas.map((v) => (
            <tr key={claveVencimiento(v)}>
              <td className="chulo"><span /></td>
              <td className="n">{textoDias(v.dias)}</td>
              <td className="n">{fmtFecha(aFecha(v.vence))}</td>
              <td>{v.nombreCliente}</td>
              <td>{v.bien}</td>
              <td className="n">{v.polizaId}</td>
              <td className="n">{v.nroPoliza ?? ''}</td>
              <td>{v.nombreAseg}</td>
              <td>{v.nombreRamo}</td>
              <td>{v.nombreProd}</td>
              <td className="d">{fmtDinero(v.prima)}</td>
              <td className="d">{fmtDinero(v.valor ?? 0)}</td>
              <td>{v.nombreAsesor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
    document.body,
  )
}
