import { describe, expect, it } from 'vitest'
import { paraContactar } from './inicioLogica'
import type { EstadoSeguimiento } from './vencimientosLogica'

const f = (id: string, dias: number, estado: EstadoSeguimiento = 'P', proximoContacto: string | null = null) => ({ id, dias, estado, proximoContacto })
const filas = [f('a', 10), f('b', 0), f('c', -20), f('d', -2), f('e', 3, 'C'), f('g', 5, 'C', '2026-12-01'), f('h', 8, 'R', '2026-12-09'), f('i', 1, 'F', '2026-12-01')]
const ids = (v: Parameters<typeof paraContactar>[1]) => paraContactar(filas, v, '2026-12-02').map((x) => x.id)

describe('a quién contactar', () => {
  it('lo que vence primero, solo sin atender', () => expect(ids('porVencer')).toEqual(['b', 'a']))
  it('lo vencido hace menos primero', () => expect(ids('vencidas')).toEqual(['d', 'c']))
  it('llamadas agendadas para hoy o antes, sin las cerradas', () => expect(ids('llamar')).toEqual(['g']))
})
