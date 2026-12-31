/**
 * apps-script-consultas.gs — Recibe las consultas del formulario de Portofino
 * y escribe una fila por cada una en la hoja de cálculo.
 *
 * NO se ejecuta en el sitio: este archivo se copia dentro de Google Apps
 * Script, en la hoja del parque. Los pasos están en docs/HOJA-DE-CONSULTAS.md.
 */

/** Nombre de la pestaña donde se apuntan las consultas. */
var HOJA = 'Consultas';

/** Encabezados de la hoja, en el orden en que se escriben las columnas. */
var ENCABEZADOS = [
  'Fecha',
  'Nombre',
  'Teléfono',
  'Correo',
  'Mensaje',
  'Página de origen',
];

/**
 * Devuelve la pestaña de consultas, creándola con sus encabezados si no está.
 * @returns {GoogleAppsScript.Spreadsheet.Sheet} La pestaña lista para escribir.
 */
function obtenerHoja() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheetByName(HOJA);
  if (!hoja) {
    hoja = libro.insertSheet(HOJA);
    hoja.appendRow(ENCABEZADOS);
    hoja.setFrozenRows(1);
    hoja.getRange(1, 1, 1, ENCABEZADOS.length).setFontWeight('bold');
  }
  return hoja;
}

/**
 * Recibe el envío del formulario y apunta la consulta.
 * @param {GoogleAppsScript.Events.DoPost} e - Petición de la página.
 * @returns {GoogleAppsScript.Content.TextOutput} Respuesta mínima.
 */
function doPost(e) {
  try {
    var datos = JSON.parse(e.postData.contents);
    obtenerHoja().appendRow([
      datos.fecha ? new Date(datos.fecha) : new Date(),
      datos.nombre || '',
      datos.telefono || '',
      datos.correo || '',
      datos.mensaje || '',
      datos.origen || '',
    ]);
    return ContentService.createTextOutput('ok');
  } catch (error) {
    // Nunca se responde con error al navegador: la consulta ya va camino de
    // WhatsApp y un fallo aquí no debe alarmar a quien la escribió.
    console.error(error);
    return ContentService.createTextOutput('error');
  }
}
