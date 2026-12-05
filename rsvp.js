// Confirmación de asistencia: guarda el nombre en Google Sheets (apps-script/Asistencia.gs).
const ASISTENCIA_URL = "https://script.google.com/macros/s/AKfycby3rDhbMebqkHfaygaLrBXd3fOLGsiZRWjJXT4FdwnICxKO1Suqd2TsidEP8jGtCIqL/exec";
// Sin URL funciona en modo simulado: no guarda nada, solo muestra el mensaje de éxito.
const SIMULADO = ASISTENCIA_URL === "PEGAR_URL_AQUI";

const dialogo = document.getElementById("rsvp");
const form = document.getElementById("rsvp-form");
const estado = document.getElementById("rsvp-estado");
const enviar = form.querySelector("[type=submit]");

const ERRORES = {
  bad_name: "Escribe tu nombre (máximo 80 letras).",
  network: "No hay conexión. Intenta de nuevo.",
  server: "Algo falló. Intenta de nuevo en un momento.",
};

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
  const r = await guardar({ nombre });
  enviar.disabled = false;
  if (!r.ok) {
    estado.textContent = ERRORES[r.error] || ERRORES.server;
    return;
  }
  form.reset();
  form.hidden = true;
  document.getElementById("rsvp-gracias").textContent = `¡Gracias, ${nombre}! Nos vemos el 30 de enero.`;
  document.getElementById("rsvp-listo").hidden = false;
});
