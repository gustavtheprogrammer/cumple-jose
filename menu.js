// Menú de arriba: la píldora va al botón bajo el mouse (o con foco) y vuelve a la página actual al salir.
const menu = document.querySelector(".menu ul");
const cursor = menu.querySelector(".menu-cursor");
const enlaces = [...menu.querySelectorAll("a")];
const actual = menu.querySelector('[aria-current="page"]') || enlaces[0];

function mover(a) {
  for (const x of enlaces) x.classList.toggle("sobre", x === a);
  cursor.style.setProperty("--x", `${a.offsetLeft}px`);
  cursor.style.setProperty("--w", `${a.offsetWidth}px`);
}
for (const a of enlaces) {
  a.addEventListener("pointerenter", () => mover(a));
  a.addEventListener("focus", () => mover(a));
}
menu.addEventListener("pointerleave", () => mover(actual));
menu.addEventListener("focusout", () => mover(actual));
mover(actual);
// el ancho cambia cuando llega Montserrat
document.fonts.ready.then(() => mover(actual));
