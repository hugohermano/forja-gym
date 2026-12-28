# Forja Gym

App web en español, sin dependencias ni compilación: HTML, CSS y JavaScript tal cual, servidos por GitHub Pages desde `main`.

- Los scripts se cargan en orden y comparten ámbito global: `data.js` (ejercicios), `core.js` (cálculos y guardado), `ui.js` (piezas comunes), `anim.js` (animaciones), `views.js` (pantallas), `workout.js` (entreno), `main.js` (arranque), `pwa.js` (instalación y actualización).
- **En cada cambio sube `VERSION` en `sw.js`.** Sin eso los móviles siguen con la versión anterior. Si añades un archivo, ponlo también en `FILES`.
- Los datos viven en `localStorage` (`forja.v1`). No cambies su forma sin convertir lo que ya está guardado.
- Los mismos archivos funcionan como artefacto de claude.ai (`window.claude`, guardado en la nube); allí no se usan `index.html`, `pwa.js`, `sw.js`, `fonts/` ni `icons/` de este repositorio.
- Todo texto que venga de la persona o de un archivo pasa por `esc()` antes de ir a HTML.
- Comprueba los cambios a 320 y 390 px de ancho.
