import { ES_AMBIENTE_PRUEBAS } from '@/lib/ambiente'

/**
 * Cambios en revisión (diciembre 2026): menú unificado en el Tablero, búsquedas que se conservan,
 * recordatorios de SOAT sin repetir y Excel de vencimientos. Solo en la copia de pruebas hasta que
 * se aprueben: para publicarlos en producción, dejar `true`.
 */
export const NOVEDADES: boolean = ES_AMBIENTE_PRUEBAS
