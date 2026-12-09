# Cumpleaños de Jose · Save the date

La página es `index.html`. Para probarla, ábrala en el navegador o use `python3 -m http.server` en esta carpeta y visite http://localhost:8000.

## Asistencia (botón "Asistir" del póster)

Cada confirmación agrega una fila (fecha, nombre) a una hoja de Google Sheets.

1. Cree una hoja nueva en Google Sheets.
2. En la hoja: Extensiones > Apps Script; pegue `apps-script/Asistencia.gs` y cambie `CORREO_AQUI` por el correo que recibe los avisos (en el repo público queda el texto de ejemplo).
3. Implementar > Nueva implementación > Aplicación web; ejecutar como "Yo"; acceso "Cualquier persona". Autorice los permisos.
4. Copie la URL de la aplicación web a `ASISTENCIA_URL` en `rsvp.js`.
5. Cada vez que cambie `Asistencia.gs` hay que publicar una nueva versión (Gestionar implementaciones > lápiz > Nueva versión).
