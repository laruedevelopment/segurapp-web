import { ES_AMBIENTE_PRUEBAS } from '@/lib/ambiente'

/**
 * Cambios de diciembre 2026: menú unificado en el Tablero, búsquedas que se conservan,
 * recordatorios de SOAT sin repetir, Excel e impresión de vencimientos y consulta del RUNT.
 * Aprobados y publicados en producción. Para ocultar cambios nuevos mientras se revisan,
 * usar `EN_REVISION` (no esta).
 */
export const NOVEDADES: boolean = true

/**
 * Para cambios que todavía se están revisando: poner `ES_AMBIENTE_PRUEBAS` (de `@/lib/ambiente`) y
 * así solo se ven en la copia de pruebas. Lo último que pasó por aquí ya está publicado: vehículos
 * que el RUNT no encuentra y mensajes para clientes con plantillas editables.
 */
export const EN_REVISION: boolean = true

/**
 * En revisión: Vencimientos y SOAT aprovechando el ancho de la pantalla. Solo en la copia de pruebas;
 * para publicarlo en producción, dejar `true`.
 */
export const VISTA_AMPLIA: boolean = ES_AMBIENTE_PRUEBAS

/**
 * En revisión: menú lateral agrupado y la guía de variables en Mensajes. Solo en la copia de
 * pruebas; para publicarlo en producción, dejar `true`.
 */
export const MENU_Y_GUIA: boolean = ES_AMBIENTE_PRUEBAS
