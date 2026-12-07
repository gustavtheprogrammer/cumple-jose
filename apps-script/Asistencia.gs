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
 * Confirmar:  { nombre, transporte }  -> { ok: true, fila } y agrega una fila con Calendario = "No".
 * Calendario: { accion: "calendario", fila, nombre } -> { ok: true } y pone Calendario = "Sí" en esa fila.
 * Errores: { ok: false, error: "bad_name" | "bad_transporte" | "bad_fila" | "server" }.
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

    if (body.accion === 'calendario') return marcarCalendario_(body.fila, nombre);

    var transporte = body.transporte;
    if (transporte !== 'Sí' && transporte !== 'No') return json_({ ok: false, error: 'bad_transporte' });

    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
      if (hoja.getLastRow() === 0) hoja.appendRow(['Fecha', 'Nombre', 'Transporte', 'Calendario']);
      // hojas creadas antes de estas columnas
      if (!hoja.getRange('C1').getValue()) hoja.getRange('C1').setValue('Transporte');
      if (!hoja.getRange('D1').getValue()) hoja.getRange('D1').setValue('Calendario');
      hoja.appendRow([new Date(), textoSeguro_(nombre), transporte, 'No']);
      var fila = hoja.getLastRow();
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true, fila: fila });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

// Solo marca la fila si el nombre coincide: evita marcar a otra persona por un número de fila equivocado.
function marcarCalendario_(fila, nombre) {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  fila = Number(fila);
  if (!(fila >= 2 && fila <= hoja.getLastRow() && fila % 1 === 0)) return json_({ ok: false, error: 'bad_fila' });
  var guardado = String(hoja.getRange(fila, 2).getValue());
  if (guardado !== nombre && guardado !== textoSeguro_(nombre)) return json_({ ok: false, error: 'bad_fila' });
  hoja.getRange(fila, 4).setValue('Sí');
  return json_({ ok: true });
}
