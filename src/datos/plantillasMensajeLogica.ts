// Plantillas de los mensajes para clientes: el texto lo ajusta la agencia y los datos de cada
// cliente entran donde van las variables entre llaves.

export const PLANTILLAS_ORIGINALES = {
  soat_por_vencer: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que el SOAT de {vehiculo} {cuando}.

Si le parece, con mucho gusto le ayudo a renovarlo a tiempo para que no se quede ni un día sin cobertura. ¿Lo coordinamos?

{despedida}`,
  soat_vencido: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Le escribo para recordarle que el SOAT de {vehiculo} {cuando}.

No quisiera que tenga un contratiempo en la vía, así que con mucho gusto le ayudo a ponerlo al día. Si ya lo renovó, cuénteme y actualizo mis datos.

{despedida}`,
  soat_sin_fecha: `{saludo}. {presentacion}. Espero que se encuentre muy bien.

Estamos pendientes de que {vehiculo} esté protegido y no tengo registrada la fecha de vencimiento de su SOAT. ¿Me ayuda confirmando hasta cuándo lo tiene vigente?

Si necesita expedirlo, con mucho gusto le colaboro.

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
  seguro_por_vencer: 'Seguro por vencer',
  seguro_vencido: 'Seguro vencido',
}

/** Las variables que se pueden usar, con su explicación. */
export const VARIABLES = {
  saludo: 'Saludo según la hora, con el nombre: "Buenos días, Carlos"',
  presentacion: '"Le saluda (usuario), de (empresa)"',
  vehiculo: '"su vehículo de placa ABC123"',
  seguro: '"el seguro de su vehículo de placa…", "su seguro de hogar"…',
  cuando: '"vence el 8 de enero de 2027 (faltan 37 días)" o "venció…"',
  fecha: 'Solo la fecha: "8 de enero de 2027"',
  dias: 'Días que faltan o que pasaron',
  nombre: 'Primer nombre del cliente, o el nombre de la empresa',
  placa: 'La placa o placas',
  aseguradora: 'Nombre de la aseguradora',
  poliza: 'Número de la póliza',
  bien: 'Bien asegurado (cuando no es un vehículo)',
  asesor: 'Nombre de quien tiene la sesión abierta',
  empresa: 'Nombre de la agencia',
  despedida: '"¡Que tenga un excelente día!", según la hora',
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
