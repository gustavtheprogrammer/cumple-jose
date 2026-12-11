// Menú de arriba: la píldora marca la página actual (no sigue al mouse: así se pidió).
const menu = document.querySelector(".menu ul");
const cursor = menu.querySelector(".menu-cursor");
const actual = menu.querySelector('[aria-current="page"]') || menu.querySelector("a");

function marcar() {
  actual.classList.add("sobre");
  cursor.style.setProperty("--x", `${actual.offsetLeft}px`);
  cursor.style.setProperty("--w", `${actual.offsetWidth}px`);
}
marcar();
// el ancho cambia cuando llega Montserrat
document.fonts.ready.then(marcar);
