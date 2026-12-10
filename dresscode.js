// Galería de Dress Code: entrada escalonada al aparecer e inclinación 3D con el mouse.
const grid = document.querySelector(".dc-grid");
const fotos = [...grid.querySelectorAll("li")];
fotos.forEach((li, i) => li.style.setProperty("--i", i));

// Mismos colores que las pantallas del póster (colores.js), uno cada 3 s
let color = 0;
function pintar() {
  const [fondo, letras] = COLORES[color++ % COLORES.length];
  document.body.style.setProperty("--fondo", fondo);
  document.body.style.setProperty("--letras", letras);
}
pintar();
setInterval(pintar, 3000);

// La galería está arriba de todo: entra apenas carga la página
requestAnimationFrame(() => grid.classList.add("visible"));

// Inclinación hasta 10° según dónde está el mouse sobre la foto (solo con mouse, no en el celular)
for (const img of grid.querySelectorAll("img")) {
  img.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = img.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    img.style.setProperty("--rx", `${-y * 20}deg`);
    img.style.setProperty("--ry", `${x * 20}deg`);
  });
  img.addEventListener("pointerleave", () => {
    img.style.removeProperty("--rx");
    img.style.removeProperty("--ry");
  });
}
