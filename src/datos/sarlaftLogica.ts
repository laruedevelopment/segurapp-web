// SARLAFT (formulario de conocimiento del cliente): qué tan reciente es, qué le falta y cómo se
// muestran sus datos. La norma pide actualizar máximo cada 3 años (cada año si es de alto riesgo).

export type ValorDato = string | number | boolean | null
export type FilaSarlaft = Record<string, string>
export type DatosSarlaft = Record<string, ValorDato | FilaSarlaft[]>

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

export interface TablaSarlaft {
  c: string
  e: string
  columnas: CampoSarlaft[]
}

const col = (c: string, e: string): CampoSarlaft => ({ c, e })
const DOC = [col('tipo_documento', 'Tipo de documento'), col('numero_documento', 'Número de documento')]

export const SECCIONES: { titulo: string; campos: CampoSarlaft[]; tablas?: TablaSarlaft[] }[] = [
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
      { c: 'direccion', e: 'Dirección' }, { c: 'ciudad', e: 'Ciudad' }, { c: 'departamento', e: 'Departamento' }, { c: 'pais', e: 'País' },
      { c: 'celular', e: 'Celular' }, { c: 'telefono', e: 'Teléfono' }, { c: 'correo', e: 'Correo' }, { c: 'correo_facturacion', e: 'Correo de facturación' },
    ],
  },
  {
    titulo: 'Actividad',
    campos: [
      { c: 'ocupacion', e: 'Ocupación' }, { c: 'profesion', e: 'Profesión' }, { c: 'tipo_actividad', e: 'Tipo de actividad' },
      { c: 'actividad_secundaria', e: 'Actividad secundaria' }, { c: 'actividad_principal', e: 'Actividad económica principal' }, { c: 'ciiu', e: 'Código CIIU' },
      { c: 'sector', e: 'Sector' }, { c: 'productos_servicios', e: 'Productos o servicios que vende' },
      { c: 'empresa', e: 'Empresa' }, { c: 'area', e: 'Área' }, { c: 'cargo', e: 'Cargo' },
      { c: 'direccion_oficina', e: 'Dirección de oficina' }, { c: 'ciudad_oficina', e: 'Ciudad de oficina' }, { c: 'departamento_oficina', e: 'Departamento de oficina' },
      { c: 'telefono_oficina', e: 'Teléfono de oficina' }, { c: 'correo_laboral', e: 'Correo laboral' },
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
    titulo: 'Impuestos',
    campos: [
      { c: 'responsable_iva', e: 'Responsable de IVA', t: 'sino' }, { c: 'responsable_rut', e: 'Responsable en el RUT', t: 'sino' },
      { c: 'responsabilidad_rut', e: 'Responsabilidades RUT' }, { c: 'correo_dian', e: 'Correo registrado en la DIAN' },
      { c: 'obligaciones_otros_paises', e: 'Obligaciones tributarias en otros países', t: 'sino' }, { c: 'detalle_obligaciones_otros_paises', e: 'En qué países' },
    ],
  },
  {
    titulo: 'Moneda extranjera',
    campos: [
      { c: 'operaciones_internacionales', e: 'Realiza operaciones internacionales', t: 'sino' }, { c: 'tipos_operaciones', e: 'Qué operaciones' },
    ],
    tablas: [
      {
        c: 'productos_extranjero', e: 'Productos en moneda extranjera',
        columnas: [
          col('tipo_producto', 'Tipo de producto'), col('numero_producto', 'Identificación o número'), col('entidad', 'Entidad'),
          col('monto', 'Monto'), col('moneda', 'Moneda'), col('pais', 'País'), col('ciudad', 'Ciudad'),
        ],
      },
    ],
  },
  {
    titulo: 'Personas expuestas políticamente',
    campos: [
      { c: 'es_pep', e: 'Es persona expuesta políticamente', t: 'sino' }, { c: 'vinculo_pep', e: 'Vínculo con una persona expuesta', t: 'sino' },
      { c: 'recursos_publicos', e: 'Maneja recursos públicos', t: 'sino' }, { c: 'detalle_recursos_publicos', e: 'Cuáles recursos públicos' },
    ],
    tablas: [
      {
        c: 'personas_pep', e: 'Personas expuestas relacionadas',
        columnas: [
          col('vinculo', 'Vínculo'), col('tipo_pep', 'Tipo de PEP'), col('nombre', 'Nombre'), ...DOC, col('nacionalidad', 'Nacionalidad'),
          col('entidad', 'Entidad'), col('cargo', 'Cargo'), col('fecha_vinculacion', 'Vinculación'), col('fecha_desvinculacion', 'Desvinculación'),
          col('cuentas_exterior', 'Cuentas en otros países'),
        ],
      },
      {
        c: 'vinculados_pep', e: 'Vinculados a la persona expuesta',
        columnas: [col('nombre_pep', 'Persona expuesta'), col('vinculo', 'Vínculo'), col('nombre', 'Nombre o razón social'), ...DOC, col('nacionalidad', 'Nacionalidad')],
      },
    ],
  },
  {
    titulo: 'Asegurados o beneficiarios distintos del tomador',
    campos: [],
    tablas: [
      {
        c: 'asegurados_beneficiarios', e: 'Asegurados o beneficiarios',
        columnas: [col('nombre', 'Nombre o razón social'), ...DOC, col('pep', 'PEP o vinculado'), col('obligaciones_otros_paises', 'Obligaciones en otros países')],
      },
    ],
  },
  {
    titulo: 'Autorizaciones y firma',
    campos: [
      { c: 'firmado', e: 'Formulario firmado', t: 'sino' }, { c: 'autoriza_datos', e: 'Autoriza el tratamiento de datos', t: 'sino' },
      { c: 'autoriza_comercial', e: 'Autoriza uso comercial de sus datos', t: 'sino' }, { c: 'autoriza_gremios', e: 'Autoriza a Fasecolda, Inverfas e INIF', t: 'sino' },
      { c: 'intermediario_autorizado', e: 'Intermediario autorizado' }, { c: 'canales_no_contactar', e: 'No quiere ser contactado por' },
    ],
  },
  {
    titulo: 'Sobre el formulario',
    campos: [
      { c: 'tipo_solicitud', e: 'Tipo de solicitud' }, { c: 'clase_vinculacion', e: 'Clase de vinculación' }, { c: 'formato', e: 'Versión del formato' },
      { c: 'numero_formulario', e: 'Número de formulario' }, { c: 'ciudad_diligenciamiento', e: 'Ciudad donde se llenó' }, { c: 'sucursal', e: 'Sucursal' },
      { c: 'fecha_verificacion', e: 'Fecha de verificación', t: 'fecha' }, { c: 'verificado_por', e: 'Verificado por' }, { c: 'observaciones_verificacion', e: 'Observaciones de la verificación' },
    ],
  },
]

const si = (c: string, e: string): CampoSarlaft => ({ c, e, t: 'sino' })
const pesos = (c: string, e: string): CampoSarlaft => ({ c, e, t: 'dinero' })
const ACCIONISTA = [...DOC, col('nombre', 'Nombre o razón social'), col('participacion', '% de participación'), col('beneficiario_final', 'Beneficiario final'), col('cotiza_en_bolsa', 'Inscrito en bolsa (RNVE)'), col('pep', 'PEP o vinculado')]

const seccion = (titulo: string) => SECCIONES.find((s) => s.titulo === titulo)!

/** Las secciones del formulario de persona jurídica (empresa). */
export const SECCIONES_JURIDICA: typeof SECCIONES = [
  {
    titulo: 'Empresa',
    campos: [
      col('razon_social', 'Nombre o razón social'), col('numero_documento', 'NIT (sin dígito de verificación)'), col('digito_verificacion', 'Dígito de verificación'),
      col('tipo_empresa', 'Tipo de empresa'), col('residencia_fiscal', 'Residencia fiscal'), col('actividad_principal', 'Actividad económica principal'),
      col('ciiu', 'Código CIIU'), col('sector', 'Sector'), col('direccion', 'Dirección de la oficina principal'), col('ciudad', 'Ciudad'),
      col('departamento', 'Departamento'), col('telefono', 'Teléfono'), col('correo', 'Correo'),
    ],
  },
  {
    titulo: 'Representante legal',
    campos: [
      col('rep_nombres', 'Nombres'), col('rep_primer_apellido', 'Primer apellido'), col('rep_segundo_apellido', 'Segundo apellido'),
      col('rep_tipo_documento', 'Tipo de documento'), col('rep_numero_documento', 'Número de documento'), { c: 'rep_fecha_expedicion', e: 'Fecha de expedición', t: 'fecha' },
      col('rep_lugar_expedicion', 'Lugar de expedición'), { c: 'rep_fecha_nacimiento', e: 'Fecha de nacimiento', t: 'fecha' }, col('rep_lugar_nacimiento', 'Lugar de nacimiento'),
      col('rep_nacionalidad', 'Nacionalidad'), col('rep_nacionalidad2', 'Segunda nacionalidad'), col('rep_correo', 'Correo'),
      col('rep_direccion', 'Dirección de residencia'), col('rep_ciudad', 'Ciudad'), col('rep_departamento', 'Departamento'),
      col('rep_pais', 'País'), col('rep_telefono', 'Teléfono o celular'),
    ],
  },
  {
    titulo: 'Accionistas y junta directiva',
    campos: [],
    tablas: [
      { c: 'accionistas', e: 'Accionistas con más del 5 %', columnas: ACCIONISTA },
      { c: 'junta_directiva', e: 'Junta directiva', columnas: [...DOC, col('nombre', 'Nombre'), col('pep', 'PEP o vinculado')] },
      { c: 'beneficiarios_finales', e: 'Beneficiarios finales', columnas: ACCIONISTA },
    ],
  },
  {
    titulo: 'Información financiera',
    campos: [
      pesos('ingresos_mensuales', 'Ingresos mensuales'), pesos('egresos_mensuales', 'Egresos mensuales'), pesos('otros_ingresos', 'Otros ingresos'),
      pesos('activos', 'Activos'), pesos('pasivos', 'Pasivos'), pesos('patrimonio', 'Patrimonio'),
      col('concepto_otros_ingresos', 'Concepto de otros ingresos'), col('origen_fondos', 'Origen de fondos'),
    ],
  },
  seccion('Impuestos'),
  seccion('Moneda extranjera'),
  {
    ...seccion('Personas expuestas políticamente'),
    campos: [
      si('es_pep', 'Algún administrador o socio es persona expuesta políticamente'), si('vinculo_pep', 'Vínculo de los administradores con una persona expuesta'),
      si('recursos_publicos', 'Algún administrador maneja recursos públicos'), col('detalle_recursos_publicos', 'Cuáles recursos públicos'),
    ],
  },
  seccion('Asegurados o beneficiarios distintos del tomador'),
  seccion('Autorizaciones y firma'),
  seccion('Sobre el formulario'),
]

export const esJuridica = (d: DatosSarlaft) => d.tipo_persona === 'juridica'
export const seccionesDe = (d: DatosSarlaft) => (esJuridica(d) ? SECCIONES_JURIDICA : SECCIONES)

/** El NIT puede estar guardado en el cliente con o sin el dígito de verificación. */
export function documentosDe(doc: string, d: DatosSarlaft): string[] {
  const dv = String(d.digito_verificacion ?? '').replace(/\D/g, '')
  return esJuridica(d) && dv ? [doc, doc + dv] : [doc]
}

/** Las filas guardadas de un cuadro (vacío si no hay). */
export const filasDe = (d: DatosSarlaft, c: string): FilaSarlaft[] => (Array.isArray(d[c]) ? d[c] : [])
const conDato = (f: FilaSarlaft) => Object.values(f).some((v) => v.trim() !== '')

const vacio = (v: DatosSarlaft[string] | undefined) => v == null || v === ''

/** Cosas que conviene revisar o completar con el cliente. */
export function avisosSarlaft(d: DatosSarlaft): string[] {
  const r: string[] = []
  if (d.firmado === false) r.push('El formulario no aparece firmado.')
  if (d.autoriza_datos === false) r.push('La persona no autoriza el tratamiento de sus datos.')
  const faltan = [
    ...(esJuridica(d)
      ? ([
          ['la actividad (CIIU o sector)', vacio(d.ciiu) && vacio(d.sector) && vacio(d.actividad_principal)],
          ['el representante legal', vacio(d.rep_numero_documento)],
          ['los accionistas', !filasDe(d, 'accionistas').some(conDato)],
        ] as [string, boolean][])
      : ([['la actividad (ocupación o tipo de actividad)', vacio(d.ocupacion) && vacio(d.tipo_actividad)]] as [string, boolean][])),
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
  if (d.operaciones_internacionales === true && vacio(d.tipos_operaciones) && !filasDe(d, 'productos_extranjero').some(conDato)) {
    r.push('Marcó operaciones internacionales y no hay detalle de cuáles.')
  }
  if ((d.es_pep === true || d.vinculo_pep === true) && !filasDe(d, 'personas_pep').some(conDato)) {
    r.push('Marcó relación con una persona expuesta políticamente y falta el anexo.')
  }
  return r
}

export const nombreDe = (d: DatosSarlaft) =>
  (esJuridica(d) ? [d.razon_social] : [d.nombres, d.primer_apellido, d.segundo_apellido]).filter(Boolean).join(' ').trim().toLocaleUpperCase('es')

/** Los datos del formulario que se guardan (sin las marcas propias de la lectura). */
export function datosParaGuardar(d: DatosSarlaft): DatosSarlaft {
  const claves = new Set(seccionesDe(d).flatMap((s) => [...s.campos, ...(s.tablas ?? [])].map((c) => c.c)))
  if (esJuridica(d)) claves.add('tipo_persona').add('tipo_documento')
  return Object.fromEntries(
    Object.entries(d)
      .map(([k, v]) => [k, Array.isArray(v) ? v.filter(conDato) : v] as const)
      .filter(([k, v]) => claves.has(k) && !vacio(v) && !(Array.isArray(v) && !v.length)),
  )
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
