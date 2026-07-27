# Autopilot Video — instrucciones para Claude Code

## Solicitud de instalación

Cuando el usuario pida clonar, instalar, configurar o ejecutar este repositorio:

1. Comprobá que Node.js sea 20 o superior.
2. Ejecutá `npm run setup` desde la raíz. No sustituyas este comando por una instalación parcial.
3. Si termina correctamente, ejecutá `npm start`.
4. Verificá `http://127.0.0.1:4173/health`.
5. Dejá el servidor activo e informá la URL `http://127.0.0.1:4173`.

No le pidas al usuario que elija entre Remotion, HyperFrames, formatos o plataformas. Esas decisiones pertenecen al Director.

## Reglas del producto

- El usuario final no necesita saber edición.
- Nunca muestres ni copies el prompt como texto del video.
- Todo texto y contenido clave debe permanecer dentro de la safe zone de la plataforma elegida.
- La selección de plataforma debe ser automática.
- Conservá el fallback a Remotion si HyperFrames falla.
- Un trabajo no está terminado hasta pasar el control de calidad y producir un MP4 válido.

## Desarrollo

```bash
npm run typecheck
npm run build
npm run doctor
```

La aplicación vive en `app/`, el pipeline en `director/` y las composiciones en `src/`. No incluyas en commits `node_modules/`, `out/`, `jobs/` ni `public/uploads/`.
