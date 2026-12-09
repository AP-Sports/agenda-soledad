# Agenda de Soledad

Agenda web sencilla para marcar los turnos fijos de Soledad.

## Archivos

- `index.html`: estructura de la página.
- `styles.css`: diseño y estilos.
- `app.js`: horarios, navegación semanal y reservas.

## Horarios configurados

- Lunes: 13:00 y 18:00.
- Miércoles: 13:00.
- Jueves: 08:00 y 10:00.

La agenda muestra el período del 9 de diciembre de 2026 al 25 de febrero de 2027. No permite crear días ni horarios nuevos.

## Datos

Las reservas se guardan en el almacenamiento local del navegador (`localStorage`). No se envían a GitHub ni a un servidor. Por eso, los cambios solo aparecen en el mismo navegador y dispositivo donde se hicieron. Si se borran los datos del navegador, las reservas guardadas pueden perderse.

## Publicación

El sitio se publica con GitHub Pages mediante el flujo de trabajo de `.github/workflows/pages.yml`.
