/**
 * Registro de asistencia: cada "Asistir" agrega una fila a la hoja de cálculo.
 *
 * INSTALACIÓN (proyecto aparte del de la galería):
 *   1. Cree una hoja nueva en Google Sheets (p. ej. "Asistencia cumple Jose").
 *   2. En la hoja: Extensiones > Apps Script. Borre lo que haya y pegue este archivo.
 *   3. Implementar > Nueva implementación > Aplicación web,
 *      ejecutar como "Yo", acceso "Cualquier persona". Autorice los permisos.
 *   4. Copie la URL de la aplicación web a ASISTENCIA_URL en rsvp.js.
 *   5. Correo de aviso: en el editor elija la función autorizarCorreo y toque Ejecutar (una vez)
 *      para dar el permiso de enviar correos.
 *   Cada vez que cambie este archivo hay que crear una nueva versión de la implementación.
 *
 * Confirmar:  { nombre, transporte: "Cartago" | "Plaza del Sol" | "No" }  -> { ok: true, fila }
 *             y agrega una fila con Calendario = "No".
 * Calendario: { accion: "calendario", fila, nombre } -> pone Calendario = "Sí" y manda el correo.
 * Aviso:      { accion: "aviso", fila, nombre } -> manda el correo con Calendario = "No"
 *             (la página lo pide al cerrar la ventana o salir sin tocar el calendario).
 * Cada confirmación manda un solo correo.
 * Errores: { ok: false, error: "bad_name" | "bad_transporte" | "bad_fila" | "server" }.
 */

var MAX_NOMBRE = 80;
// 'Sí' sin lugar: páginas viejas guardadas en caché que todavía no preguntan desde dónde.
var TRANSPORTE = ['Cartago', 'Plaza del Sol', 'No', 'Sí'];
var CORREO = 'CORREO_AQUI'; // recibe el correo de cada confirmación; el correo real se pone solo en Apps Script (el repo es público)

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

    if (body.accion === 'calendario' || body.accion === 'aviso') {
      return avisar_(body.fila, nombre, body.accion === 'calendario');
    }

    var transporte = body.transporte;
    if (TRANSPORTE.indexOf(transporte) < 0) return json_({ ok: false, error: 'bad_transporte' });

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

// Marca el calendario (si agendó) y manda el correo una sola vez por confirmación.
// Solo actúa si el nombre coincide con la fila: evita tocar a otra persona por un número equivocado.
function avisar_(fila, nombre, agendo) {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  fila = Number(fila);
  if (!(fila >= 2 && fila <= hoja.getLastRow() && fila % 1 === 0)) return json_({ ok: false, error: 'bad_fila' });
  var f = hoja.getRange(fila, 1, 1, 4).getValues()[0]; // [Fecha, Nombre, Transporte, Calendario]
  if (String(f[1]) !== nombre && String(f[1]) !== textoSeguro_(nombre)) return json_({ ok: false, error: 'bad_fila' });

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (agendo) hoja.getRange(fila, 4).setValue('Sí');
    // Recordar qué confirmaciones ya avisaron, fuera de la hoja. La fecha en la clave evita
    // confundir filas si se borran filas y los números se corren.
    var props = PropertiesService.getScriptProperties();
    var clave = 'aviso_' + fila + '_' + (f[0] instanceof Date ? f[0].getTime() : f[0]);
    if (!props.getProperty(clave)) {
      props.setProperty(clave, '1');
      MailApp.sendEmail(CORREO, 'Registro de Fiesta', textoAviso_(nombre, f[2], agendo ? 'Sí' : 'No'));
    }
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

function textoAviso_(nombre, transporte, calendario) {
  var si = function (v) { return v === 'Sí' ? 'sí' : 'no'; };
  var pidio = transporte === 'No' ? 'no solicitó transporte'
    : 'sí solicitó transporte' + (transporte === 'Sí' ? '' : ' desde ' + transporte);
  return 'La persona "' + nombre + '" confirmó su asistencia para la fiesta, además ' +
    pidio + ' para ese día.\n\n' +
    'Y por último, queremos confirmarte que ' + si(calendario) +
    ' agregó al calendario la fecha de tu cumpleaños.';
}

// Ejecutar una vez desde el editor: solo sirve para que Google pida el permiso de enviar correos.
function autorizarCorreo() {
  Logger.log('Correos disponibles hoy: ' + MailApp.getRemainingDailyQuota());
}
