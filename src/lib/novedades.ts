import { ES_AMBIENTE_PRUEBAS } from '@/lib/ambiente'

/**
 * Cambios de diciembre 2026: menú unificado en el Tablero, búsquedas que se conservan,
 * recordatorios de SOAT sin repetir, Excel e impresión de vencimientos y consulta del RUNT.
 * Aprobados y publicados en producción. Para ocultar cambios nuevos mientras se revisan,
 * usar `EN_REVISION` (no esta).
 */
export const NOVEDADES: boolean = true

/**
 * Cambios que todavía se están revisando: solo en la copia de pruebas. Hoy: qué hacer con los
 * vehículos que el RUNT no encuentra (descartar o consultar con otro propietario) y el mensaje
 * ya escrito para el cliente (WhatsApp o copiar) en SOAT y vencimientos.
 * Para publicarlos en producción, dejar `true`.
 */
export const EN_REVISION: boolean = ES_AMBIENTE_PRUEBAS
