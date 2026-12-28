import { ES_AMBIENTE_PRUEBAS } from '@/lib/ambiente'

/**
 * Cambios de diciembre 2026: menú unificado en el Tablero, búsquedas que se conservan,
 * recordatorios de SOAT sin repetir, Excel e impresión de vencimientos y consulta del RUNT.
 * Aprobados y publicados en producción.
 *
 * Para ocultar cambios nuevos mientras se revisan, crear otra marca igual a `ES_AMBIENTE_PRUEBAS`
 * (de `@/lib/ambiente`) y así solo se ven en la copia de pruebas; no reutilizar estas.
 */
export const NOVEDADES: boolean = true

/** Publicado: vehículos que el RUNT no encuentra y mensajes para clientes con plantillas editables. */
export const EN_REVISION: boolean = true

/** Publicado: Vencimientos y SOAT aprovechando el ancho de la pantalla. */
export const VISTA_AMPLIA: boolean = true

/** Publicado: menú lateral e Inicio agrupados, y la guía de variables en Mensajes. */
export const MENU_Y_GUIA: boolean = true

/** Publicado: tarjeta de SOAT en Inicio. */
export const SOAT_EN_INICIO: boolean = true

/** Publicado: exportar la lista de SOAT a Excel (con casillas para escoger). */
export const EXCEL_SOAT: boolean = true

/** Publicado: al guardar una póliza nueva de vehículo se consulta el RUNT si no hay SOAT vigente. */
export const RUNT_AL_GUARDAR: boolean = true

/** Publicado: textos 'Consultar RUNT de nuevo' y 'Corregir registro'. */
export const TEXTOS_RUNT: boolean = true

/**
 * Publicado: la pantalla de SOAT lista todas las placas: también las que solo tienen registrado el
 * SOAT y las de pólizas de vehículo en otros ramos.
 */
export const SOAT_TODAS: boolean = true

/** Publicado: el resultado de consultar el RUNT en SOAT queda en una ventana hasta cerrarla. */
export const RESULTADO_RUNT: boolean = true

/** Publicado: pantalla para depurar los recordatorios de SOAT repetidos. */
export const SOAT_REPETIDOS: boolean = true

/**
 * Publicado: SOAT/RTM (técnico-mecánica junto al SOAT), aviso al registrar un SOAT repetido y
 * Tablero sin recordatorios vacíos.
 */
export const SOAT_RTM: boolean = true

/** Publicado: historial y ficha del RUNT de la póliza al final de la página (no en la barra fija) y ocultables. */
export const SECCIONES_POLIZA: boolean = true

/** Publicado: las técnico-mecánicas por vencer salen en la lista de Vencimientos (ramo sin marcar). */
export const RTM_EN_VENCIMIENTOS: boolean = true

/** Publicado: cualquier usuario puede descartar vehículos y recordatorios (en SOAT/RTM y Vencimientos). */
export const DESCARTAR_TODOS: boolean = true

/** Publicado: editar desde Mensajes el texto de la técnico-mecánica. */
export const RTM_EDITABLE: boolean = true

/** Publicado: líneas de emergencia de las aseguradoras y búsqueda rápida en el Inicio. */
export const BUSQUEDA_RAPIDA: boolean = true

/**
 * Publicado: se dice "línea de asistencia" (no "de emergencia"), los números salen en la tabla de
 * aseguradoras y el SOAT arranca sin marcar en Vencimientos.
 */
export const ASISTENCIA: boolean = true

/** Publicado: módulo SARLAFT y permisos por rol. */
export const SARLAFT: boolean = true

/** Aplazado: guardar y abrir el enlace al PDF (Drive u otro). Oculto también en pruebas. */
export const ENLACE_PDF: boolean = false

/**
 * Publicado: cada persona cambia su contraseña (y la temporal que da un administrador se cambia al
 * entrar). El administrador ya no escribe contraseñas.
 */
export const CLAVE_PROPIA: boolean = true

/**
 * Publicado: consultar el RUNT a mano consulta de verdad (solo reutiliza lo de hace pocos minutos) y
 * explica cuándo se reutilizó. Requiere la versión nueva de la función consultar-runt.
 */
export const RUNT_ACTUAL: boolean = true

/**
 * Publicado: «¿Olvidó su contraseña?» deja elegir una nueva escribiendo el usuario y el correo
 * registrado, sin administrador. Requiere la función recuperar_clave y la versión nueva de login.
 */
export const RECUPERAR_CLAVE: boolean = true

/**
 * Publicado: un producto «REC …» (por ejemplo REC FULL AMPARO) sin número ni prima también es un
 * recordatorio vacío y no cuenta en el Tablero.
 */
export const REC_VACIOS: boolean = true

/**
 * Publicado: la lista de Pólizas no muestra los recordatorios vacíos que ya vencieron (miles de REC SOAT y
 * REC RTM viejos); una casilla permite verlos. No se borra ni se cambia nada.
 */
export const OCULTAR_RECORDATORIOS_VIEJOS: boolean = true

/**
 * Publicado: pantalla de Recordatorios para ofrecerle seguros a los clientes más adelante (aparte de las
 * pólizas). Requiere la migración 20261215150000_recordatorios_oferta.sql.
 */
export const RECORDATORIOS_OFERTA: boolean = true

/** En revisión: botón «Recordar» en la póliza para crear un recordatorio de oferta con el cliente y la fecha ya puestos. */
export const RECORDAR_DESDE_POLIZA: boolean = ES_AMBIENTE_PRUEBAS

/**
 * En revisión: «Descartar recordatorio» (a la derecha, junto a los otros botones del SOAT), «Volver a recordar el …»
 * en lugar de «Volver a llamar» y estados del seguimiento: Por recordar, Pendiente, En proceso, Renovada, No renovar.
 */
export const TEXTOS_SEGUIMIENTO: boolean = ES_AMBIENTE_PRUEBAS

/**
 * Publicado: crear un SARLAFT a mano y editar uno ya guardado (queda copia de lo anterior). Requiere la migración
 * 20261217090000_sarlaft_editar.sql.
 */
export const SARLAFT_EDITABLE: boolean = true

/** Publicado: SARLAFT de persona jurídica (leer, crear, editar y generar el PDF). */
export const SARLAFT_JURIDICA: boolean = true

/** Publicado: al guardar un anexo que devuelve toda la prima, ofrecer marcar como anulada la póliza. */
export const ANULAR_POR_ANEXO: boolean = true

/** Publicado: las anuladas tampoco salen como vigentes en la búsqueda rápida, pólizas del cliente, celular, historial y SARLAFT. */
export const ANULADAS_EN_CONSULTAS: boolean = true

/** Publicado: en la búsqueda rápida, los recordatorios sin aseguradora salen en una sola línea y sin repetirse. */
export const RECORDATORIOS_EN_BUSQUEDA: boolean = true

/** Publicado: si arriba ya sale el SOAT según el RUNT, su recordatorio no se repite en otro cuadro. */
export const SOAT_SIN_REPETIR: boolean = true

/** Publicado: botón para consultar el RUNT desde la búsqueda rápida cuando falta el SOAT o la RTM. */
export const RUNT_EN_BUSQUEDA: boolean = true

/** En revisión: el cuadro del RUNT de la búsqueda rápida muestra también la revisión técnico-mecánica. */
export const RTM_EN_BUSQUEDA: boolean = true

/** En revisión: en la búsqueda rápida, una póliza y sus anexos salen en un solo cuadro. */
export const ANEXOS_EN_UN_CUADRO: boolean = ES_AMBIENTE_PRUEBAS
