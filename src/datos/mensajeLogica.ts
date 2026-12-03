import { extraerPlacas } from '@/lib/placa'
import { PLANTILLAS_ORIGINALES, rellenar, type Plantillas, type Valores } from './plantillasMensajeLogica'

// Mensaje para escribirle a un cliente sobre su SOAT o su seguro: cercano, con los datos exactos y
// listo para enviar o copiar. El texto sale de una plantilla que la agencia puede cambiar.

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

function nombreCliente(cliente: string | null) {
  const n = (cliente ?? '').trim()
  if (!n) return ''
  return esEmpresa(n) ? nombrePropio(n) : nombrePropio(n.split(/\s+/)[0])
}

/** Lo que es igual en todos los mensajes: saludo, presentación y despedida. */
function valoresComunes(cliente: string | null, r: Remitente, ahora: Date): Valores {
  const { saludo, despedida } = saludoDeHora(ahora)
  const nombre = nombreCliente(cliente)
  const asesor = r.persona?.trim() ? nombrePropio(r.persona.trim().split(/\s+/)[0]) : ''
  return {
    saludo: !nombre ? saludo : `${saludo}, ${esEmpresa(cliente!) ? 'equipo de ' : ''}${nombre}`,
    presentacion: asesor ? `Le saluda ${asesor}, de ${r.empresa}` : `Le saludamos de ${r.empresa}`,
    nombre,
    asesor,
    empresa: r.empresa,
    despedida,
  }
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
  /** Revisión técnico-mecánica, si se conoce. */
  rtmVence?: string | null
  rtmDias?: number | null
}

/** La frase de la técnico-mecánica; vacía si no se conoce (el renglón no sale). */
function fraseRtm(d: DatosSoat): string {
  if (!d.rtmVence || d.rtmDias == null) return ''
  const primero = d.dias != null && d.rtmDias < d.dias ? ' Es lo primero que se le vence.' : ''
  return `También le cuento que la revisión técnico-mecánica ${cuandoVence(d.rtmVence, d.rtmDias)}.${primero}`.replace('También le cuento que la', 'Además, la')
}

export function mensajeSoat(d: DatosSoat, remitente: Remitente, ahora: Date, plantillas: Plantillas = PLANTILLAS_ORIGINALES): string {
  const conFecha = !!d.vence && d.dias != null
  const clave = !conFecha ? 'soat_sin_fecha' : d.dias! < 0 ? 'soat_vencido' : 'soat_por_vencer'
  return rellenar(plantillas[clave], {
    ...valoresComunes(d.cliente, remitente, ahora),
    vehiculo: `su vehículo ${placas(d.placa ? [d.placa] : [])}`.trim(),
    placa: d.placa,
    seguro: 'su SOAT',
    rtm: fraseRtm(d),
    cuando: conFecha ? cuandoVence(d.vence!, d.dias!) : '',
    fecha: conFecha ? fechaLarga(d.vence!) : '',
    dias: conFecha ? String(Math.abs(d.dias!)) : '',
  })
}

/** Aviso de la revisión técnico-mecánica de un vehículo. */
export function mensajeRtm(d: { cliente: string | null; placa: string; vence: string; dias: number }, remitente: Remitente, ahora: Date): string {
  const cierre =
    d.dias < 0
      ? 'Para que no tenga contratiempos en la vía, le recomiendo hacerla pronto. Si ya la hizo, cuénteme y actualizo mis datos.'
      : 'Le aviso con tiempo para que la pueda programar sin afanes. Si le puedo ayudar en algo, cuente conmigo.'
  return rellenar(`{saludo}. {presentacion}. Espero que se encuentre muy bien.\n\nLe escribo para recordarle que la revisión técnico-mecánica de {vehiculo} {cuando}.\n\n${cierre}\n\n{despedida}`, {
    ...valoresComunes(d.cliente, remitente, ahora),
    vehiculo: `su vehículo ${placas(d.placa ? [d.placa] : [])}`.trim(),
    cuando: cuandoVence(d.vence, d.dias),
  })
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
  /** Técnico-mecánica del vehículo (solo se usa en mensajes de SOAT). */
  rtmVence?: string | null
  rtmDias?: number | null
}

type Clase = { tipo: 'vehiculo' } | { tipo: 'otro'; nombre: string; conBien: boolean }

function claseDe(ramo: string | null, producto: string | null): Clase {
  const t = `${ramo ?? ''} ${producto ?? ''}`.toUpperCase()
  const otro = (nombre: string, conBien = false): Clase => ({ tipo: 'otro', nombre, conBien })
  if (/CUMPLIMIENTO|SERIEDAD/.test(t)) return otro('póliza de cumplimiento', true)
  if (/RESPONSABILIDAD|\bR\.?C\b/.test(t) && !/LIVIANOS|PESADOS|AUTOM|MOTO/.test(t)) return otro('póliza de responsabilidad civil', true)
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

export function mensajeSeguro(d: DatosSeguro, remitente: Remitente, ahora: Date, plantillas: Plantillas = PLANTILLAS_ORIGINALES): string {
  const lista = extraerPlacas(d.bien)
  if (/\bSOAT\b/i.test(`${d.ramo ?? ''} ${d.producto ?? ''}`)) {
    return mensajeSoat({ cliente: d.cliente, placa: lista.join(', '), vence: d.vence, dias: d.dias, rtmVence: d.rtmVence, rtmDias: d.rtmDias }, remitente, ahora, plantillas)
  }
  const clase = claseDe(d.ramo, d.producto)
  const bien = (d.bien ?? '').trim()
  const conBien = clase.tipo === 'otro' && clase.conBien && !!bien && bien.length <= 90 && !/^COLECTIV/i.test(bien) && bien.toUpperCase() !== (d.cliente ?? '').trim().toUpperCase()
  const vehiculo = clase.tipo === 'vehiculo' ? `su vehículo ${placas(lista)}`.trim() : ''
  return rellenar(plantillas[d.dias < 0 ? 'seguro_vencido' : 'seguro_por_vencer'], {
    ...valoresComunes(d.cliente, remitente, ahora),
    seguro: clase.tipo === 'vehiculo' ? `el seguro de ${vehiculo}` : `su ${clase.nombre}`,
    vehiculo,
    placa: lista.join(', '),
    cuando: cuandoVence(d.vence, d.dias),
    fecha: fechaLarga(d.vence),
    dias: String(Math.abs(d.dias)),
    aseguradora: d.aseguradora ? nombrePropio(d.aseguradora) : '',
    poliza: d.nroPoliza ?? '',
    bien: conBien ? bien : '',
  })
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
