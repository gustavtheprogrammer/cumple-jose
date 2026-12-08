// Confirmación de asistencia: guarda nombre, transporte y si agendó en Google Sheets (apps-script/Asistencia.gs).
const ASISTENCIA_URL = "https://script.google.com/macros/s/AKfycby3rDhbMebqkHfaygaLrBXd3fOLGsiZRWjJXT4FdwnICxKO1Suqd2TsidEP8jGtCIqL/exec";
// Sin URL funciona en modo simulado: no guarda nada, solo muestra el mensaje de éxito.
const SIMULADO = ASISTENCIA_URL === "PEGAR_URL_AQUI";

const dialogo = document.getElementById("rsvp");
const form = document.getElementById("rsvp-form");
const estado = document.getElementById("rsvp-estado");
const enviar = form.querySelector("[type=submit]");

const ERRORES = {
  bad_name: "Escribe tu nombre (máximo 80 letras).",
  bad_transporte: "Elige si necesitas transporte.",
  network: "No hay conexión. Intenta de nuevo.",
  server: "Algo falló. Intenta de nuevo en un momento.",
};

// Agregar al calendario: Android abre Google Calendar; iPhone, Mac y Windows usan evento.ics.
// Las horas son UTC: 4pm a 2am en Costa Rica (UTC-6). Si cambian, cambiar también evento.ics.
const calendario = document.getElementById("btn-calendario");
if (/Android/i.test(navigator.userAgent)) {
  calendario.href = "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent("Cumpleaños de Jose") +
    "&dates=20270130T220000Z/20270131T080000Z" +
    "&location=" + encodeURIComponent("El Moro, Lindora, Santa Ana, Costa Rica");
  calendario.target = "_blank";
  calendario.rel = "noopener";
}
// Correo de aviso (lo manda Apps Script): "calendario" si toca Agregar al calendario,
// "aviso" si cierra la ventana o sale de la página sin tocarlo. Solo el primero cuenta.
let confirmado = null; // { fila, nombre } de la última confirmación
function avisar(accion) {
  if (!confirmado || SIMULADO) return;
  // keepalive: que llegue aunque el navegador abra el calendario o se cierre la página
  fetch(ASISTENCIA_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ accion, ...confirmado }),
    keepalive: true,
  }).catch(() => {});
  confirmado = null;
}
calendario.addEventListener("click", () => avisar("calendario"));
dialogo.addEventListener("close", () => avisar("aviso"));
addEventListener("pagehide", () => avisar("aviso"));

document.getElementById("btn-asistir").addEventListener("click", () => {
  form.hidden = false;
  document.getElementById("rsvp-listo").hidden = true;
  estado.textContent = "";
  dialogo.showModal();
});

dialogo.addEventListener("click", (e) => {
  if (e.target === dialogo || e.target.closest("[data-cerrar]")) dialogo.close();
});

async function guardar(datos) {
  if (SIMULADO) {
    await new Promise((r) => setTimeout(r, 600));
    return { ok: true };
  }
  let res;
  try {
    res = await fetch(ASISTENCIA_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // evita preflight CORS
      body: JSON.stringify(datos),
    });
  } catch (e) {
    return { ok: false, error: "network" };
  }
  try { return await res.json(); } catch (e) { return { ok: false, error: "server" }; }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nombre = form.nombre.value.trim();
  enviar.disabled = true; // evita filas repetidas por doble toque
  estado.textContent = "Enviando…";
  const r = await guardar({ nombre, transporte: form.transporte.value });
  enviar.disabled = false;
  if (!r.ok) {
    estado.textContent = ERRORES[r.error] || ERRORES.server;
    return;
  }
  confirmado = r.fila ? { fila: r.fila, nombre } : null;
  form.reset();
  form.hidden = true;
  document.getElementById("rsvp-gracias").textContent = `¡Gracias, ${nombre}! Nos vemos el 30 de enero.`;
  document.getElementById("rsvp-listo").hidden = false;
});
