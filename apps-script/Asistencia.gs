/**
 * Registro de asistencia: cada "Asistir" agrega una fila a la hoja de cálculo.
 *
 * INSTALACIÓN (proyecto aparte del de la galería):
 *   1. Cree una hoja nueva en Google Sheets (p. ej. "Asistencia cumple Jose").
 *   2. En la hoja: Extensiones > Apps Script. Borre lo que haya y pegue este archivo.
 *   3. Implementar > Nueva implementación > Aplicación web,
 *      ejecutar como "Yo", acceso "Cualquier persona". Autorice los permisos.
 *   4. Copie la URL de la aplicación web a ASISTENCIA_URL en rsvp.js.
 *   Cada vez que cambie este archivo hay que crear una nueva versión de la implementación.
 *
 * Respuestas: { ok: true } o { ok: false, error: "bad_name" | "server" }.
 */

var MAX_NOMBRE = 80;

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Evita que un nombre como "=IMPORTXML(...)" se ejecute como fórmula en la hoja.
function textoSeguro_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function doPost(e) {
  try {
    var body;
    try {
      body = JSON.parse((e && e.postData && e.postData.contents) || '');
    } catch (parseErr) {
      return json_({ ok: false, error: 'server' });
    }
    if (!body || typeof body !== 'object') return json_({ ok: false, error: 'server' });

    var nombre = String(body.nombre || '').replace(/\s+/g, ' ').trim();
    if (!nombre || nombre.length > MAX_NOMBRE) return json_({ ok: false, error: 'bad_name' });

    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
      if (hoja.getLastRow() === 0) hoja.appendRow(['Fecha', 'Nombre']);
      hoja.appendRow([new Date(), textoSeguro_(nombre)]);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}
