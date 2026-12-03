import { describe, expect, it } from 'vitest'
import type { PolizaLista } from '@/lib/tipos'
import { prepararFilas } from '@/paginas/reportes/calculos'
import {
  FILTROS_TABLERO_VACIOS as V,
  agruparTablero, arbolAnioMes, calidadDatos, cruceAsegRamo, porMesInicio, comparacionDe, filasHojaVencimientos, nombreHojaVencimientos, variacionPct, vencidasRecientes, contarActivos, filtrarTablero, opcionesTablero, rangoRelativo, textoRelativa, totales,
} from './logica'

const HOY = new Date(2026, 10, 19)
let sig = 1
const pol = (d: Partial<PolizaLista>) => ({ id: sig++, estado_poliza_id: 'I', valor_poliza: 0, prima_poliza: 0, ...d }) as PolizaLista
const filas = prepararFilas([
  pol({ nombre_ramo: 'SOAT', nombre_aseg: 'ESTADO', nombre_cliente: 'ANA', fini_poliza: '2025-03-10', ffin_poliza: '2026-03-10', valor_poliza: 100, prima_poliza: 80 }),
  pol({ nombre_ramo: 'SOAT', nombre_aseg: 'SURA', nombre_cliente: 'LUIS', fini_poliza: '2026-12-01', ffin_poliza: '2027-12-01', valor_poliza: 300, prima_poliza: 250, bien_asegurado: 'ABC123' }),
  pol({ nombre_ramo: 'HOGAR', nombre_aseg: 'ESTADO', nombre_cliente: 'ANA', fini_poliza: '2026-06-15', ffin_poliza: '2026-12-10', valor_poliza: 600, prima_poliza: 500 }),
  pol({ nombre_ramo: null, nombre_aseg: 'ESTADO', nombre_cliente: 'ZOE', fini_poliza: '2026-06-20', ffin_poliza: '2026-11-25', valor_poliza: 50, prima_poliza: 40, estado_poliza_id: 'A' }),
])

describe('rangoRelativo', () => {
  it('siguiente 12 meses = igual que Power BI', () => {
    const r = rangoRelativo({ sentido: 'siguiente', n: 12, unidad: 'meses' }, HOY)
    expect([r.desde, r.hasta]).toEqual([new Date(2026, 10, 19), new Date(2027, 10, 18)])
  })
  it('siguiente 30 días, anterior 7 días', () => {
    expect(rangoRelativo({ sentido: 'siguiente', n: 30, unidad: 'dias' }, HOY).hasta).toEqual(new Date(2026, 11, 18))
    const a = rangoRelativo({ sentido: 'anterior', n: 7, unidad: 'dias' }, HOY)
    expect([a.desde, a.hasta]).toEqual([new Date(2026, 10, 12), new Date(2026, 10, 18)])
  })
  it('fin de mes no se desborda', () => {
    expect(rangoRelativo({ sentido: 'siguiente', n: 1, unidad: 'meses' }, new Date(2026, 0, 31)).hasta).toEqual(new Date(2026, 1, 27))
  })
  it('este mes / este año / esta semana', () => {
    const m = rangoRelativo({ sentido: 'este', n: 1, unidad: 'meses' }, HOY)
    expect([m.desde, m.hasta]).toEqual([new Date(2026, 10, 1), new Date(2026, 10, 30)])
    expect(rangoRelativo({ sentido: 'este', n: 1, unidad: 'anios' }, HOY).hasta).toEqual(new Date(2026, 11, 31))
    expect(rangoRelativo({ sentido: 'este', n: 1, unidad: 'semanas' }, HOY).desde).toEqual(new Date(2026, 10, 16))
  })
  it('texto', () => {
    expect(textoRelativa({ sentido: 'siguiente', n: 12, unidad: 'meses' })).toBe('Siguientes 12 meses')
    expect(textoRelativa({ sentido: 'este', n: 1, unidad: 'anios' })).toBe('Este año')
  })
})

describe('filtrarTablero', () => {
  it('sin filtros excluye anuladas', () => {
    expect(filtrarTablero(filas, V, HOY)).toHaveLength(3)
    expect(filtrarTablero(filas, { ...V, incluirAnuladas: true }, HOY)).toHaveLength(4)
  })
  it('selección múltiple por dimensión', () => {
    expect(filtrarTablero(filas, { ...V, aseg: ['SURA', 'ESTADO'] }, HOY)).toHaveLength(3)
    expect(filtrarTablero(filas, { ...V, ramo: ['SOAT'], aseg: ['ESTADO'] }, HOY)).toHaveLength(1)
    expect(filtrarTablero(filas, { ...V, cliente: ['ANA'] }, HOY)).toHaveLength(2)
  })
  it('año y mes de inicio', () => {
    expect(filtrarTablero(filas, { ...V, anios: [2026] }, HOY)).toHaveLength(2)
    expect(filtrarTablero(filas, { ...V, meses: ['2025-03'] }, HOY)).toHaveLength(1)
    expect(filtrarTablero(filas, { ...V, anios: [2025], meses: ['2026-12'] }, HOY)).toHaveLength(2)
  })
  it('vencimiento relativo y por rango', () => {
    const f = filtrarTablero(filas, { ...V, ffinRel: { sentido: 'siguiente', n: 1, unidad: 'meses' } }, HOY)
    expect(f.map((r) => r.p.nombre_ramo)).toEqual(['HOGAR'])
    expect(filtrarTablero(filas, { ...V, ffinRango: { desde: new Date(2027, 0, 1), hasta: null } }, HOY)).toHaveLength(1)
  })
  it('bien asegurado y búsqueda, sin tildes', () => {
    expect(filtrarTablero(filas, { ...V, bien: 'abc' }, HOY)).toHaveLength(1)
    expect(filtrarTablero(filas, { ...V, busqueda: 'luís' }, HOY)).toHaveLength(1)
  })
  it('solo con fecha de inicio (como el Power BI)', () => {
    const conSin = prepararFilas([pol({ nombre_ramo: 'SOAT', ffin_poliza: '2027-01-01' }), pol({ nombre_ramo: 'HOGAR', fini_poliza: '2026-01-01', ffin_poliza: '2027-01-01' })])
    // El SOAT sin número ni prima es un recordatorio: no cuenta salvo que se pida.
    expect(filtrarTablero(conSin, V, HOY)).toHaveLength(1)
    expect(filtrarTablero(conSin, { ...V, recordatorios: true }, HOY)).toHaveLength(2)
    expect(filtrarTablero(conSin, { ...V, recordatorios: true, soloConInicio: true }, HOY)).toHaveLength(1)
    expect(contarActivos({ ...V, soloConInicio: true })).toBe(1)
  })
  it('filtra por origen', () => {
    const o = prepararFilas([pol({ origen: 'ia' }), pol({ origen: 'manual' }), pol({ origen: 'masiva' }), pol({ origen: null })])
    expect(filtrarTablero(o, V, HOY)).toHaveLength(4)
    expect(filtrarTablero(o, { ...V, origen: 'ia' }, HOY)).toHaveLength(1)
    expect(filtrarTablero(o, { ...V, origen: 'sin' }, HOY)).toHaveLength(1)
    expect(contarActivos({ ...V, origen: 'masiva' })).toBe(1)
  })
  it('estado vigentes / vencidas', () => {
    expect(filtrarTablero(filas, { ...V, estado: 'vigentes' }, HOY)).toHaveLength(2)
    expect(filtrarTablero(filas, { ...V, estado: 'vencidas' }, HOY)).toHaveLength(1)
  })
})

describe('opciones, árbol y agrupación', () => {
  it('opciones cruzadas: el filtro de la propia dimensión no se aplica', () => {
    const o = opcionesTablero(filas, { ...V, ramo: ['SOAT'], aseg: ['SURA'] }, HOY, 'aseg')
    expect(o.map((x) => x.nombre)).toEqual(['ESTADO', 'SURA'])
    expect(o.find((x) => x.nombre === 'ESTADO')?.n).toBe(1)
  })
  it('árbol año → mes, más reciente primero', () => {
    const a = arbolAnioMes(filas)
    expect(a.map((x) => x.anio)).toEqual([2026, 2025])
    expect(a[0].meses.map((m) => m.clave)).toEqual(['2026-06', '2026-12'])
  })
  it('agrupa con peso y ordena por la medida', () => {
    const f = filtrarTablero(filas, V, HOY)
    const g = agruparTablero(f, 'ramo')
    expect(g.map((x) => x.nombre)).toEqual(['HOGAR', 'SOAT'])
    expect(g[0]).toMatchObject({ valor: 600, registros: 1 })
    expect(g[0].pesoValor).toBeCloseTo(0.6)
    expect(agruparTablero(f, 'ramo', 'registros')[0].nombre).toBe('SOAT')
    expect(totales(f)).toEqual({ registros: 3, valor: 1000, prima: 830 })
  })
  it('cuenta filtros activos', () => {
    expect(contarActivos(V)).toBe(0)
    expect(contarActivos({ ...V, aseg: ['X'], ramo: ['Y'], anios: [2026], bien: 'a' })).toBe(4)
  })
})

describe('vencidasRecientes', () => {
  const f = (d: Partial<PolizaLista>) => prepararFilas([pol({ cliente_id: 1, ramo_id: 7, ...d })])[0]
  it('cuenta las vencidas de los últimos 90 días y descuenta las ya renovadas', () => {
    const vieja = f({ bien_asegurado: 'ABC123', ffin_poliza: '2026-10-01' })
    const renovada = f({ bien_asegurado: 'ABC123', ffin_poliza: '2027-10-01' })
    const sinRen = f({ bien_asegurado: 'KTL356', ffin_poliza: '2026-11-01' })
    const antigua = f({ bien_asegurado: 'DSR643', ffin_poliza: '2025-01-01' })
    const sinBien = f({ bien_asegurado: null, ffin_poliza: '2026-11-10' })
    const todas2 = [vieja, renovada, sinRen, antigua, sinBien]
    expect(vencidasRecientes(todas2, todas2, HOY)).toEqual({ vencidas: 3, sinRenovar: 2 })
    expect(vencidasRecientes([], todas2, HOY)).toEqual({ vencidas: 0, sinRenovar: 0 })
  })
})

describe('comparacionDe', () => {
  it('rango de inicio: el mismo largo justo antes', () => {
    const c = comparacionDe({ ...V, fini: { desde: new Date(2026, 0, 1), hasta: new Date(2026, 2, 31) } }, 'anterior')!
    expect(c.filtros.fini.hasta).toEqual(new Date(2025, 11, 31))
    expect(c.filtros.fini.desde).toEqual(new Date(2025, 9, 3))
  })
  it('rango de inicio: mismas fechas del año anterior', () => {
    const c = comparacionDe({ ...V, fini: { desde: new Date(2026, 0, 1), hasta: new Date(2026, 2, 31) } }, 'anioAnterior')!
    expect([c.filtros.fini.desde, c.filtros.fini.hasta]).toEqual([new Date(2025, 0, 1), new Date(2025, 2, 31)])
  })
  it('un solo año escogido: el año anterior', () => {
    const c = comparacionDe({ ...V, anios: [2026] }, 'anterior')!
    expect(c.filtros.anios).toEqual([2025])
    expect(c.etiqueta).toBe('2025')
  })
  it('sin período comparable: null', () => {
    expect(comparacionDe(V, 'anterior')).toBeNull()
    expect(comparacionDe({ ...V, anios: [2025, 2026] }, 'anterior')).toBeNull()
    expect(comparacionDe({ ...V, fini: { desde: new Date(2026, 0, 1), hasta: null } }, 'anterior')).toBeNull()
  })
  it('variación', () => {
    expect(variacionPct(150, 100)).toBe(50)
    expect(variacionPct(50, 100)).toBe(-50)
    expect(variacionPct(10, 0)).toBeNull()
  })
})

describe('hoja de vencimientos del Excel', () => {
  const todas2 = prepararFilas([
    pol({ ffin_poliza: '2026-08-09' }), // ya venció
    pol({ ffin_poliza: '2026-12-05' }),
    pol({ ffin_poliza: '2027-03-01' }),
    pol({ ffin_poliza: '2028-01-01' }), // fuera de 12 meses
    pol({ ffin_poliza: null }),
  ])
  it('sin ventana: 12 meses, como la pestaña', () => {
    expect(nombreHojaVencimientos()).toBe('Vencimientos')
    expect(filasHojaVencimientos(todas2, V, HOY).map((r) => r.p.ffin_poliza)).toEqual(['2026-12-05', '2027-03-01'])
  })
  it('con ventana: todo lo filtrado que tiene fecha de vencimiento', () => {
    const f = { ...V, ffinRel: { sentido: 'anterior' as const, n: 120, unidad: 'dias' as const } }
    expect(filasHojaVencimientos(todas2, f, HOY)).toHaveLength(4) // las 4 con fecha: ya están filtradas por la ventana
  })
})

describe('lo que venía del Dashboard y Reportes', () => {
  const filas = prepararFilas([
    { id: 1, nombre_aseg: 'SURA', nombre_ramo: 'VIDA', nombre_asesor: 'A', nombre_cliente: 'C', prima_poliza: 100, valor_poliza: 120, fini_poliza: '2026-03-10', ffin_poliza: '2027-03-10', fexp_poliza: '2026-03-01', fcreado: '2026-03-02T15:00:00Z', estado_poliza_id: 'C' },
    { id: 2, nombre_aseg: 'SURA', nombre_ramo: 'HOGAR', prima_poliza: 0, valor_poliza: 0, fini_poliza: '2025-03-01', ffin_poliza: null, estado_poliza_id: 'C' },
  ] as never)
  it('filtra por fecha de expedición y de registro', () => {
    const r = { desde: new Date(2026, 2, 1), hasta: new Date(2026, 2, 31) }
    expect(filtrarTablero(filas, { ...V, fexp: r }, new Date(2026, 11, 2)).map((x) => x.p.id)).toEqual([1])
    expect(filtrarTablero(filas, { ...V, freg: r }, new Date(2026, 11, 2)).map((x) => x.p.id)).toEqual([1])
  })
  it('mensual, cruce y calidad de datos', () => {
    expect(porMesInicio(filas, 2026).prima[2]).toBe(100)
    expect(porMesInicio(filas, 2025).registros[2]).toBe(1)
    const c = cruceAsegRamo(filas, 'valor')
    expect(c.celdas[c.aseg.indexOf('SURA')][c.ramo.indexOf('VIDA')]).toBe(120)
    expect(calidadDatos(filas)).toMatchObject({ sinAsesor: 1, sinCliente: 1, sinPrima: 1, sinVencimiento: 1, sinRamo: 0 })
  })
})
