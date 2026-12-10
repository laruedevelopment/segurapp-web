// SARLAFT (formulario de conocimiento del cliente): qué tan reciente es, qué le falta y cómo se
// muestran sus datos. La norma pide actualizar máximo cada 3 años (cada año si es de alto riesgo).

export type ValorDato = string | number | boolean | null
export type DatosSarlaft = Record<string, ValorDato>

export interface ResumenSarlaft {
  id: number
  doc_norm: string
  tipo_documento: string | null
  nombre: string
  fecha_diligenciamiento: string
  aseguradora: string | null
  enlace: string | null
  anulado: boolean
}
export interface Sarlaft extends ResumenSarlaft {
  datos: DatosSarlaft
  fcreado: string
}

export type EstadoSarlaft = 'vigente' | 'porActualizar' | 'vencido'
export const ESTADOS: Record<EstadoSarlaft, { texto: string; tono: 'verde' | 'alerta' | 'peligro' }> = {
  vigente: { texto: 'Al día', tono: 'verde' },
  porActualizar: { texto: 'Conviene actualizar', tono: 'alerta' },
  vencido: { texto: 'Vencido', tono: 'peligro' },
}

function sumarAnios(iso: string, anios: number) {
  const [a, m, d] = iso.split('-').map(Number)
  const f = new Date(Date.UTC(a + anios, m - 1, d))
  // 29 de febrero + 1 año → 28 de febrero.
  if (f.getUTCMonth() !== m - 1) f.setUTCDate(0)
  return f.toISOString().slice(0, 10)
}

/** Menos de un año: al día. De uno a tres: conviene actualizar. Tres o más: vencido. */
export function estadoSarlaft(fecha: string, hoy: string): EstadoSarlaft {
  if (hoy >= sumarAnios(fecha, 3)) return 'vencido'
  return hoy >= sumarAnios(fecha, 1) ? 'porActualizar' : 'vigente'
}

/** El más reciente (sin anular) de cada persona, primero los más antiguos. */
export function porPersona<T extends ResumenSarlaft>(filas: T[]): T[] {
  const ultimo = new Map<string, T>()
  for (const f of filas) {
    if (f.anulado) continue
    const previo = ultimo.get(f.doc_norm)
    if (!previo || f.fecha_diligenciamiento > previo.fecha_diligenciamiento || (f.fecha_diligenciamiento === previo.fecha_diligenciamiento && f.id > previo.id)) {
      ultimo.set(f.doc_norm, f)
    }
  }
  return [...ultimo.values()].sort((a, b) => a.fecha_diligenciamiento.localeCompare(b.fecha_diligenciamiento) || a.nombre.localeCompare(b.nombre))
}

export type TipoCampo = 'texto' | 'fecha' | 'dinero' | 'numero' | 'sino'
export interface CampoSarlaft {
  c: string
  e: string
  t?: TipoCampo
}

export const SECCIONES: { titulo: string; campos: CampoSarlaft[] }[] = [
  {
    titulo: 'Identificación',
    campos: [
      { c: 'nombres', e: 'Nombres' }, { c: 'primer_apellido', e: 'Primer apellido' }, { c: 'segundo_apellido', e: 'Segundo apellido' },
      { c: 'tipo_documento', e: 'Tipo de documento' }, { c: 'numero_documento', e: 'Número de documento' }, { c: 'fecha_expedicion', e: 'Fecha de expedición', t: 'fecha' },
      { c: 'lugar_expedicion', e: 'Lugar de expedición' }, { c: 'fecha_nacimiento', e: 'Fecha de nacimiento', t: 'fecha' }, { c: 'lugar_nacimiento', e: 'Lugar de nacimiento' },
      { c: 'nacionalidad', e: 'Nacionalidad' }, { c: 'sexo', e: 'Sexo' }, { c: 'estado_civil', e: 'Estado civil' },
      { c: 'numero_hijos', e: 'Número de hijos', t: 'numero' }, { c: 'vivienda_propia', e: 'Vivienda propia', t: 'sino' }, { c: 'tiene_vehiculo', e: 'Tiene vehículo', t: 'sino' },
    ],
  },
  {
    titulo: 'Contacto',
    campos: [
      { c: 'direccion', e: 'Dirección' }, { c: 'ciudad', e: 'Ciudad' }, { c: 'departamento', e: 'Departamento' },
      { c: 'celular', e: 'Celular' }, { c: 'telefono', e: 'Teléfono' }, { c: 'correo', e: 'Correo' },
    ],
  },
  {
    titulo: 'Actividad',
    campos: [
      { c: 'ocupacion', e: 'Ocupación' }, { c: 'profesion', e: 'Profesión' }, { c: 'tipo_actividad', e: 'Tipo de actividad' }, { c: 'ciiu', e: 'Código CIIU' },
      { c: 'empresa', e: 'Empresa' }, { c: 'cargo', e: 'Cargo' }, { c: 'direccion_oficina', e: 'Dirección de oficina' },
    ],
  },
  {
    titulo: 'Información financiera',
    campos: [
      { c: 'ingresos_mensuales', e: 'Ingresos mensuales', t: 'dinero' }, { c: 'egresos_mensuales', e: 'Egresos mensuales', t: 'dinero' }, { c: 'otros_ingresos', e: 'Otros ingresos', t: 'dinero' },
      { c: 'activos', e: 'Activos', t: 'dinero' }, { c: 'pasivos', e: 'Pasivos', t: 'dinero' }, { c: 'patrimonio', e: 'Patrimonio', t: 'dinero' },
      { c: 'concepto_otros_ingresos', e: 'Concepto de otros ingresos' }, { c: 'origen_fondos', e: 'Origen de fondos' },
    ],
  },
  {
    titulo: 'Declaraciones',
    campos: [
      { c: 'es_pep', e: 'Persona expuesta políticamente', t: 'sino' }, { c: 'vinculo_pep', e: 'Vínculo con una persona expuesta', t: 'sino' },
      { c: 'recursos_publicos', e: 'Maneja recursos públicos', t: 'sino' }, { c: 'operaciones_internacionales', e: 'Operaciones internacionales', t: 'sino' },
      { c: 'obligaciones_otros_paises', e: 'Obligaciones tributarias en otros países', t: 'sino' }, { c: 'autoriza_comercial', e: 'Autoriza uso comercial de sus datos', t: 'sino' },
      { c: 'firmado', e: 'Formulario firmado', t: 'sino' },
    ],
  },
  {
    titulo: 'Sobre el formulario',
    campos: [
      { c: 'ciudad_diligenciamiento', e: 'Ciudad donde se llenó' }, { c: 'tipo_solicitud', e: 'Tipo de solicitud' }, { c: 'clase_vinculacion', e: 'Clase de vinculación' },
    ],
  },
]

const vacio = (v: ValorDato | undefined) => v == null || v === ''

/** Cosas que conviene revisar o completar con el cliente. */
export function avisosSarlaft(d: DatosSarlaft): string[] {
  const r: string[] = []
  if (d.firmado === false) r.push('El formulario no aparece firmado.')
  const faltan = [
    ['la actividad (ocupación o tipo de actividad)', vacio(d.ocupacion) && vacio(d.tipo_actividad)],
    ['los ingresos mensuales', vacio(d.ingresos_mensuales)],
    ['los egresos mensuales', vacio(d.egresos_mensuales)],
    ['la dirección', vacio(d.direccion)],
  ].filter(([, f]) => f).map(([t]) => t)
  if (faltan.length) r.push(`Falta ${faltan.join(', ')} (la norma lo pide).`)
  if (!vacio(d.ciiu) && !/^\d{4}$/.test(String(d.ciiu).trim())) r.push(`El código CIIU "${d.ciiu}" no tiene 4 dígitos.`)
  const { activos: a, pasivos: p, patrimonio: n } = d
  if (typeof a === 'number' && typeof p === 'number') {
    if (vacio(n)) r.push('El patrimonio está sin llenar.')
    else if (n !== a - p) r.push('El patrimonio no coincide con activos menos pasivos.')
  }
  return r
}

export const nombreDe = (d: DatosSarlaft) => [d.nombres, d.primer_apellido, d.segundo_apellido].filter(Boolean).join(' ').trim().toLocaleUpperCase('es')

/** Los datos del formulario que se guardan (sin las marcas propias de la lectura). */
export function datosParaGuardar(d: DatosSarlaft): DatosSarlaft {
  const claves = new Set(SECCIONES.flatMap((s) => s.campos.map((c) => c.c)))
  return Object.fromEntries(Object.entries(d).filter(([k, v]) => claves.has(k) && !vacio(v)))
}

/** El enlace al archivo debe ser una dirección https; vacío también vale. */
export function enlaceValido(s: string): boolean {
  const t = s.trim()
  if (!t) return true
  try {
    return new URL(t).protocol === 'https:' && t.length <= 1000
  } catch {
    return false
  }
}
