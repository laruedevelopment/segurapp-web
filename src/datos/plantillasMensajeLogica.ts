// Plantillas de los mensajes para clientes: el texto lo ajusta la agencia y los datos de cada
// cliente entran donde van las variables entre llaves.

export const PLANTILLAS_ORIGINALES = {
  soat_por_vencer: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que el SOAT de {vehiculo} {cuando}.

{rtm}

Si le parece, con mucho gusto le ayudo a renovarlo a tiempo para que no se quede ni un día sin cobertura. ¿Lo coordinamos?

{despedida}`,
  soat_vencido: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que el SOAT de {vehiculo} {cuando}.

{rtm}

No quisiera que tenga un contratiempo en la vía, así que con mucho gusto le ayudo a ponerlo al día. Si ya lo renovó, cuénteme y actualizo mis datos.

{despedida}`,
  soat_sin_fecha: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Estamos pendientes de que {vehiculo} esté protegido y no tengo registrada la fecha de vencimiento de su SOAT. ¿Me ayuda confirmando hasta cuándo lo tiene vigente?

Si necesita expedirlo, con mucho gusto le colaboro.

{despedida}`,
  rtm_por_vencer: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que la revisión técnico-mecánica de {vehiculo} {cuando}.

Le aviso con tiempo para que la pueda programar sin afanes. Si le puedo ayudar en algo, cuente conmigo.

{despedida}`,
  rtm_vencido: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que la revisión técnico-mecánica de {vehiculo} {cuando}.

Para que no tenga contratiempos en la vía, le recomiendo hacerla pronto. Si ya la hizo, cuénteme y actualizo mis datos.

{despedida}`,
  seguro_por_vencer: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que {seguro} {cuando}.

Aseguradora: {aseguradora}
Póliza No. {poliza}
Bien asegurado: {bien}

Quisiera acompañarle con la renovación con tiempo, para que no se quede ni un día sin protección. ¿Cuándo le queda bien que lo revisemos?

{despedida}`,
  seguro_vencido: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que {seguro} {cuando}.

Aseguradora: {aseguradora}
Póliza No. {poliza}
Bien asegurado: {bien}

Quiero ayudarle a recuperar la protección lo antes posible. Si ya hizo la renovación por otro medio, cuénteme y actualizo mis datos.

{despedida}`,
}

export type ClavePlantilla = keyof typeof PLANTILLAS_ORIGINALES
export type Plantillas = Record<ClavePlantilla, string>
export const MAXIMO_PLANTILLA = 2000

export const NOMBRES_PLANTILLA: Record<ClavePlantilla, string> = {
  soat_por_vencer: 'SOAT por vencer',
  soat_vencido: 'SOAT vencido',
  soat_sin_fecha: 'SOAT sin fecha registrada',
  rtm_por_vencer: 'Técnico-mecánica por vencer',
  rtm_vencido: 'Técnico-mecánica vencida',
  seguro_por_vencer: 'Seguro por vencer',
  seguro_vencido: 'Seguro vencido',
}

/** Las variables que se pueden usar, explicadas para quien escribe el mensaje. */
export const VARIABLES = {
  saludo: 'El saludo según la hora, con el nombre del cliente. Cambia solo entre días, tardes y noches.',
  presentacion: 'Dice quién escribe: la persona que tiene la sesión abierta y el nombre de la agencia.',
  vehiculo: 'El vehículo del cliente con su placa, ya redactado para ponerlo dentro de una frase.',
  seguro: 'El seguro que vence, ya redactado según su tipo: vehículo, hogar, vida, cumplimiento…',
  cuando: 'La frase completa del vencimiento: dice si vence o ya venció, la fecha y los días. Es la más útil.',
  fecha: 'Solo la fecha de vencimiento, sin más palabras.',
  dias: 'Solo el número de días que faltan, o que pasaron si ya venció.',
  nombre: 'El primer nombre del cliente. Si es una empresa, su nombre completo.',
  placa: 'Solo la placa, o las placas si son varios vehículos.',
  aseguradora: 'La compañía de seguros de la póliza. No se usa en los mensajes de SOAT.',
  poliza: 'El número de la póliza. No se usa en los mensajes de SOAT.',
  bien: 'Lo asegurado cuando no es un vehículo: una dirección, un contrato… No se usa en SOAT.',
  asesor: 'El primer nombre de quien tiene la sesión abierta.',
  empresa: 'El nombre de la agencia.',
  despedida: 'La despedida según la hora: excelente día, excelente tarde o feliz noche.',
  rtm: 'La frase de la revisión técnico-mecánica. Solo en mensajes de SOAT, y solo si el RUNT trajo la fecha.',
}

/** Nombre corto de cada variable, para mostrarla. */
export const NOMBRES_VARIABLE: Record<keyof typeof VARIABLES, string> = {
  saludo: 'Saludo',
  presentacion: 'Presentación',
  vehiculo: 'Vehículo',
  seguro: 'Seguro',
  cuando: 'Cuándo vence',
  fecha: 'Fecha',
  dias: 'Días',
  nombre: 'Nombre',
  placa: 'Placa',
  aseguradora: 'Aseguradora',
  poliza: 'Número de póliza',
  bien: 'Bien asegurado',
  asesor: 'Asesor',
  empresa: 'Agencia',
  despedida: 'Despedida',
  rtm: 'Técnico-mecánica',
}

export type Variable = keyof typeof VARIABLES
export type Valores = Partial<Record<Variable, string>>

const MARCA = /\{([a-záéíóúñ_]+)\}/gi
const existe = (v: string): v is Variable => Object.hasOwn(VARIABLES, v)

/** Variables escritas que no existen (para avisar antes de guardar). */
export function variablesDesconocidas(texto: string): string[] {
  return [...new Set([...texto.matchAll(MARCA)].map((m) => m[1]).filter((v) => !existe(v)))]
}

/**
 * Pone los datos en la plantilla. Un renglón cuyas variables quedaron todas vacías (por ejemplo
 * "Póliza No. {poliza}" sin número) se quita completo.
 */
export function rellenar(plantilla: string, valores: Valores): string {
  const lineas: string[] = []
  for (const linea of plantilla.replace(/\r/g, '').split('\n')) {
    const usadas = [...linea.matchAll(MARCA)].map((m) => m[1]).filter(existe)
    if (usadas.length && usadas.every((v) => !valores[v])) continue
    lineas.push(linea.replace(MARCA, (todo, v: string) => (existe(v) ? (valores[v] ?? '') : todo)))
  }
  return lineas
    .join('\n')
    .replace(/(?<!\.)\.\.(?!\.)/g, '.')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
