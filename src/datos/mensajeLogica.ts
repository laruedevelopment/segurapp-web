import { extraerPlacas } from '@/lib/placa'

// Mensaje para escribirle a un cliente sobre su SOAT o su seguro: cercano, con los datos exactos y
// listo para enviar o copiar. Sin emojis ni negritas, para que se vea igual en cualquier lado.

export interface Remitente {
  /** Nombre de quien escribe (el usuario de la sesión). */
  persona: string | null
  empresa: string
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** "8 de enero de 2027" a partir de AAAA-MM-DD. */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} de ${MESES[m - 1]} de ${a}`
}

export function saludoDeHora(ahora: Date) {
  const h = ahora.getHours()
  if (h >= 5 && h < 12) return { saludo: 'Buenos días', despedida: '¡Que tenga un excelente día!' }
  if (h >= 12 && h < 19) return { saludo: 'Buenas tardes', despedida: '¡Que tenga una excelente tarde!' }
  return { saludo: 'Buenas noches', despedida: '¡Que tenga una feliz noche!' }
}

const SIGLAS = /^(SAS|S\.A\.S\.?|SA|S\.A\.?|LTDA\.?|E\.U\.?|HDI|SBS|AXA|BBVA|PH|P\.H\.?|IPS|ESP|E\.S\.P\.?)$/
const MENUDAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e'])

/** "SEGUROS DEL ESTADO S.A." → "Seguros del Estado S.A." */
export function nombrePropio(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((p, i) => {
      if (SIGLAS.test(p.toUpperCase())) return p.toUpperCase()
      const min = p.toLocaleLowerCase('es')
      if (i > 0 && MENUDAS.has(min)) return min
      return min.charAt(0).toLocaleUpperCase('es') + min.slice(1)
    })
    .join(' ')
}

const EMPRESA = /\b(S\.?\s?A\.?\s?S|S\.\s?A\b|SA$|LTDA|LIMITADA|E\.U|FUNDACI[OÓ]N|ASOCIACI[OÓ]N|COOPERATIVA|CONSORCIO|UNI[OÓ]N TEMPORAL|EDIFICIO|CONJUNTO|COLEGIO|CORPORACI[OÓ]N|INSTITUTO|IGLESIA|JUNTA|SOCIEDAD|INVERSIONES|CONSTRUCTORA|TRANSPORTES|COMERCIALIZADORA|SERVICIOS|INGENIER[IÍ]A|CL[IÍ]NICA|CENTRO)\b|S\.A\.?S?\.?$/i

export const esEmpresa = (nombre: string) => EMPRESA.test(nombre.trim())

/** "Buenos días, Javier." o, para una empresa, "Buenos días, equipo de …". */
function encabezado(cliente: string | null, saludo: string) {
  const n = (cliente ?? '').trim()
  if (!n) return `${saludo}.`
  if (esEmpresa(n)) return `${saludo}, equipo de ${nombrePropio(n)}.`
  return `${saludo}, ${nombrePropio(n.split(/\s+/)[0])}.`
}

function presentacion(r: Remitente) {
  const p = r.persona?.trim().split(/\s+/)[0]
  return `${p ? `Le saluda ${nombrePropio(p)}, de ${r.empresa}.` : `Le saludamos de ${r.empresa}.`} Espero que se encuentre muy bien.`
}

/** "vence el 8 de enero de 2027 (faltan 37 días)". */
export function cuandoVence(vence: string, dias: number): string {
  const f = fechaLarga(vence)
  if (dias === 0) return `vence hoy, ${f}`
  if (dias === 1) return `vence mañana, ${f}`
  if (dias > 1) return `vence el ${f} (faltan ${dias} días)`
  if (dias === -1) return `venció ayer, ${f}`
  return `venció el ${f} (hace ${-dias} días)`
}

const armar = (partes: string[]) => partes.filter(Boolean).join('\n\n')

function placas(lista: string[]) {
  if (lista.length === 0) return ''
  if (lista.length === 1) return `de placa ${lista[0]}`
  if (lista.length > 6) return `de sus ${lista.length} vehículos`
  return `de placas ${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`
}

export interface DatosSoat {
  cliente: string | null
  placa: string
  /** AAAA-MM-DD; null si no se tiene la fecha del SOAT. */
  vence: string | null
  dias: number | null
}

export function mensajeSoat(d: DatosSoat, remitente: Remitente, ahora: Date): string {
  const { saludo, despedida } = saludoDeHora(ahora)
  const inicio = [encabezado(d.cliente, saludo), presentacion(remitente)].join(' ')
  const vehiculo = `su vehículo ${placas(d.placa ? [d.placa] : [])}`.trim()
  if (!d.vence || d.dias == null) {
    return armar([
      inicio,
      `Estamos pendientes de que ${vehiculo} esté protegido y no tengo registrada la fecha de vencimiento de su SOAT. ¿Me ayuda confirmando hasta cuándo lo tiene vigente?`,
      'Si necesita expedirlo, con mucho gusto le colaboro.',
      despedida,
    ])
  }
  const cierre =
    d.dias < 0
      ? 'No quisiera que tenga un contratiempo en la vía, así que con mucho gusto le ayudo a ponerlo al día. Si ya lo renovó, cuénteme y actualizo mis datos.'
      : 'Si le parece, con mucho gusto le ayudo a renovarlo a tiempo para que no se quede ni un día sin cobertura. ¿Lo coordinamos?'
  return armar([inicio, `Le escribo para recordarle que el SOAT de ${vehiculo} ${cuandoVence(d.vence, d.dias)}.`, cierre, despedida])
}

export interface DatosSeguro {
  cliente: string | null
  ramo: string | null
  producto: string | null
  aseguradora: string | null
  nroPoliza: string | null
  /** Placa(s) o descripción del bien asegurado. */
  bien: string | null
  vence: string
  dias: number
}

type Clase = { tipo: 'vehiculo' } | { tipo: 'otro'; nombre: string; femenino?: boolean; conBien: boolean }

function claseDe(ramo: string | null, producto: string | null): Clase {
  const t = `${ramo ?? ''} ${producto ?? ''}`.toUpperCase()
  const otro = (nombre: string, conBien = false, femenino = false): Clase => ({ tipo: 'otro', nombre, conBien, femenino })
  if (/CUMPLIMIENTO|SERIEDAD/.test(t)) return otro('póliza de cumplimiento', true, true)
  if (/RESPONSABILIDAD|\bR\.?C\b/.test(t) && !/LIVIANOS|PESADOS|AUTOM|MOTO/.test(t)) return otro('póliza de responsabilidad civil', true, true)
  if (/LIVIANOS|PESADOS|AUTOM|MOTO|VEH[IÍ]CUL/.test(t)) return { tipo: 'vehiculo' }
  if (/HOGAR/.test(t)) return otro('seguro de hogar', true)
  if (/COPROPIEDAD|ZONAS COMUNES/.test(t)) return otro('seguro de la copropiedad', true)
  if (/ACCIDENTE/.test(t)) return otro('seguro de accidentes')
  if (/SALUD|M[EÉ]DIC/.test(t)) return otro('seguro de salud')
  if (/VIDA/.test(t)) return otro('seguro de vida')
  if (/ARRIEND|ARRENDAM/.test(t)) return otro('seguro de arrendamiento', true)
  if (/TRANSPORTE/.test(t)) return otro('seguro de transporte', true)
  const r = (ramo ?? '').trim().toLocaleLowerCase('es')
  return otro(r && !/recordatorio|general|vari/.test(r) ? `seguro de ${r}` : 'seguro', true)
}

/** Los recordatorios de técnico-mecánica no se envían por ahora. */
export const admiteMensaje = (ramo: string | null, producto: string | null) => !/T[EÉ]CNIC?O[\s-]*MEC|TECNOMEC|\bRTM\b/i.test(`${ramo ?? ''} ${producto ?? ''}`)

export function mensajeSeguro(d: DatosSeguro, remitente: Remitente, ahora: Date): string {
  const lista = extraerPlacas(d.bien)
  if (/\bSOAT\b/i.test(`${d.ramo ?? ''} ${d.producto ?? ''}`)) {
    return mensajeSoat({ cliente: d.cliente, placa: lista.join(', '), vence: d.vence, dias: d.dias }, remitente, ahora)
  }
  const { saludo, despedida } = saludoDeHora(ahora)
  const clase = claseDe(d.ramo, d.producto)
  const que = clase.tipo === 'vehiculo' ? `el seguro de su vehículo ${placas(lista)}`.trim() : `su ${clase.nombre}`
  const bien = (d.bien ?? '').trim()
  const detalle = [
    d.aseguradora ? `Aseguradora: ${nombrePropio(d.aseguradora)}` : '',
    d.nroPoliza ? `Póliza No. ${d.nroPoliza}` : '',
    clase.tipo === 'otro' && clase.conBien && bien && bien.length <= 90 && !/^COLECTIV/i.test(bien) && bien.toUpperCase() !== (d.cliente ?? '').trim().toUpperCase() ? `Bien asegurado: ${bien}` : '',
  ].filter(Boolean)
  const lo = clase.tipo === 'otro' && clase.femenino ? 'la' : 'lo'
  const cierre =
    d.dias < 0
      ? `Quiero ayudarle a recuperar la protección lo antes posible. Si ya ${lo} renovó por otro medio, cuénteme y actualizo mis datos.`
      : 'Quisiera acompañarle con la renovación con tiempo, para que no se quede ni un día sin protección. ¿Cuándo le queda bien que lo revisemos?'
  return armar([
    [encabezado(d.cliente, saludo), presentacion(remitente)].join(' '),
    `Le escribo para recordarle que ${que} ${cuandoVence(d.vence, d.dias)}.`,
    detalle.join('\n'),
    cierre,
    despedida,
  ])
}

/** El primer celular colombiano que aparezca (aunque haya un fijo antes), listo para WhatsApp. */
export function celularWhatsapp(tel: string | null | undefined): string | null {
  for (const trozo of (tel ?? '').split(/[/,;|]|\s-\s|\sy\s|\so\s/i)) {
    const d = trozo.replace(/\D/g, '')
    if (d.length === 10 && d.startsWith('3')) return `57${d}`
    if (d.length === 12 && d.startsWith('573')) return d
    if (d.length === 20 && d[0] === '3' && d[10] === '3') return `57${d.slice(0, 10)}`
  }
  return null
}
