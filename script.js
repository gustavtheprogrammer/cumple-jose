// Duraciones en milisegundos.
const TIMING = {
  liveSlide: 500,     // entrada desde la derecha (todas las escenas)
  salida: 400,        // salida hacia la izquierda (todas las escenas)
  liveStagger: 150,
  liveHold: 1000,
  fade: 300,          // solo para prefers-reduced-motion
  frontStagger: 120,
  frontHold: 1500,
  tonightStagger: 100,
  tonightHold: 1200,
  countdownHold: 4100, // 0.5 entrada + 4.1 quieto + 0.4 salida = 5 s
};

// Hora de Costa Rica (UTC-6, sin horario de verano), así cuenta bien desde cualquier país.
const EVENTO = new Date("2027-01-30T16:00:00-06:00");

function faltan() {
  const s = Math.max(0, Math.floor((EVENTO - Date.now()) / 1000));
  if (s === 0) return ["ES", "HOY"];
  // días:horas:minutos:segundos en una sola línea
  return [[Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0")).join(":")];
}

const SCENES = [
  { type: "live", lines: ["SAVE", "THE", "DATE"] },
  { type: "front", lines: ["30", "01", "27"] },
  { type: "tonight", lines: ["JOSE'S", "30TH", "BIRTHDAY"] },
  { type: "live", lines: ["SANTA", "ANA,", "SAN", "JOSÉ"] },
  { type: "countdown", lines: faltan() },
];

// [fondo, letras] por pantalla, en orden; si hay más pantallas que colores, vuelve a empezar.
const COLORES = [
  ["#B8AB3C", "#DBDD35"],
  ["#142C46", "#386290"],
  ["#C93417", "#E97431"],
  ["#B8AB3C", "#DBDD35"], // 4 y 5 intercambiadas a pedido
  ["#9F1C30", "#CB3C4D"],
];

const STAGGER = {
  live: TIMING.liveStagger,
  front: TIMING.frontStagger,
  tonight: TIMING.tonightStagger,
  countdown: TIMING.frontStagger,
};
const HOLD = {
  live: TIMING.liveHold,
  front: TIMING.frontHold,
  tonight: TIMING.tonightHold,
  countdown: TIMING.countdownHold,
};

// Escalonado total: la última línea arranca (n - 1) pasos después de la primera.
const escalonado = ({ type, lines }) => (lines.length - 1) * STAGGER[type];
// Tiempo en pantalla antes de salir: entrada + pausa.
const duracion = (e) => escalonado(e) + TIMING.liveSlide + HOLD[e.type];
const salida = (e) => escalonado(e) + TIMING.salida;

const poster = document.querySelector(".poster");
const css = {
  "--slide": TIMING.liveSlide,
  "--stagger-live": TIMING.liveStagger,
  "--fade": TIMING.fade,
  "--salida": TIMING.salida,
  "--stagger-front": TIMING.frontStagger,
  "--stagger-tonight": TIMING.tonightStagger,
};
for (const [nombre, ms] of Object.entries(css)) poster.style.setProperty(nombre, `${ms}ms`);

const escenas = SCENES.map(({ type, lines }, n) => {
  const el = document.createElement("section");
  el.className = `scene ${type}`;
  const [fondo, letras] = COLORES[n % COLORES.length];
  el.style.setProperty("--fondo", fondo);
  el.style.setProperty("--letras", letras);
  el.innerHTML = lines
    .map((texto, i) => `<span class="line"><span style="--i:${i}">${texto}</span></span>`)
    .join("");
  poster.append(el);
  return el;
});

// El contador se reescribe cada segundo; si llegó la hora pasa a "ES HOY".
const contador = escenas[SCENES.findIndex((e) => e.type === "countdown")];
function actualizar() {
  const lineas = faltan();
  const spans = contador.querySelectorAll(".line > span");
  if (spans.length !== lineas.length) {
    contador.innerHTML = lineas
      .map((t, i) => `<span class="line"><span style="--i:${i}">${t}</span></span>`).join("");
  } else spans.forEach((el, i) => { if (el.textContent !== lineas[i]) el.textContent = lineas[i]; });
}
setInterval(actualizar, 1000);

// Quitar y volver a poner .active reinicia las animaciones CSS en cada vuelta.
// El pie toma los colores de la pantalla actual: fondo oscurecido, botones del color de las letras.
// La ventana de confirmación copia estos colores al abrirse (rsvp.js) y no cambia mientras está abierta.
const pie = document.querySelector(".footer");
// Texto del botón relleno: oscuro sobre colores claros, blanco sobre oscuros (que se lea).
const esClaro = (hex) => {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 130;
};
function pintarPie(i) {
  const [fondo, letras] = COLORES[i % COLORES.length];
  pie.style.setProperty("--marino", `color-mix(in srgb, ${fondo} 35%, black)`);
  pie.style.setProperty("--marino-oscuro", `color-mix(in srgb, ${fondo} 20%, black)`);
  pie.style.setProperty("--acento", letras);
  pie.style.setProperty("--borde", letras);
  pie.style.setProperty("--texto-boton", esClaro(letras) ? "#111" : "#fff");
}
console.assert(esClaro("#DBDD35") && !esClaro("#386290"), "esClaro");

function mostrar(i) {
  pintarPie(i);
  escenas.forEach((el, j) => {
    el.classList.remove("leaving");
    el.classList.toggle("active", i === j);
  });
  setTimeout(salir, duracion(SCENES[i]), i);
}

// Las letras se van a la izquierda y después entra la siguiente escena.
function salir(i) {
  escenas[i].classList.replace("active", "leaving");
  setTimeout(mostrar, salida(SCENES[i]), (i + 1) % SCENES.length);
}

// Esperar la fuente evita que la primera vuelta salga en el fallback.
document.fonts.load('1em "TAN Buster"').finally(() => mostrar(0));
