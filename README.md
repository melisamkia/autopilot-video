# Autopilot Video

Un director de video autónomo para personas que no editan. El usuario describe una idea o sube material; el sistema decide el guion, formato, plataforma, estilo, ritmo y motor, renderiza el MP4 y controla su calidad antes de entregarlo.

Construido con Remotion, HyperFrames, React, TypeScript y una sesión autenticada de Codex CLI o Claude Code.

## Instalación automática

Pedile esto a Codex o Claude Code:

> Cloná este repositorio, ejecutá la instalación de Autopilot Video, verificá que pase el doctor y dejá la aplicación iniciada.

El agente debe ejecutar:

```bash
git clone https://github.com/melisamkia/autopilot-video.git
cd autopilot-video
npm run setup
npm start
```

Después abrí [http://127.0.0.1:4173](http://127.0.0.1:4173).

## Instalación manual

Requisitos:

- Node.js 20 o superior.
- npm 10 o superior.
- Una sesión iniciada en [Codex CLI](https://developers.openai.com/codex/cli/) o [Claude Code](https://docs.anthropic.com/en/docs/claude-code).

```bash
npm run setup
npm start
```

`npm run setup` instala exactamente las versiones del lockfile, crea los directorios locales, verifica TypeScript, construye Remotion y ejecuta el diagnóstico.

Comandos útiles:

```bash
npm run doctor       # comprueba el entorno
npm run check        # typecheck + build
npm run auto -- "Creá un reel para presentar mi producto"
npm run dev          # abre Remotion Studio
```

## Cómo funciona

1. El usuario escribe su intención o adjunta videos, imágenes, audio o PDF.
2. El Director genera un guion audiovisual original; la instrucción del usuario nunca se muestra como contenido.
3. Decide automáticamente destino, formato y motor.
4. Remotion produce las piezas editoriales; HyperFrames queda disponible para motion HTML avanzado.
5. El control de calidad revisa archivo, legibilidad, variedad, formato, filtración del prompt y safe zone.
6. Si el texto no entra, el sistema lo simplifica y vuelve a renderizar.

## Plataformas y safe zones

Autopilot incluye zonas seguras conservadoras para:

- TikTok
- Instagram Reels
- YouTube Shorts
- LinkedIn
- YouTube horizontal
- Vertical, cuadrado y horizontal genéricos

Todo texto, métricas, listas y CTA se mantienen físicamente dentro del área protegida. El Director selecciona la plataforma sin preguntarle al usuario.

## Proveedor de IA

Autopilot detecta Codex primero y Claude Code después. Para elegir uno explícitamente:

```bash
AUTOPILOT_AI_PROVIDER=codex npm start
AUTOPILOT_AI_PROVIDER=claude npm start
```

También se puede definir `AUTOPILOT_MODEL`. Consultá [.env.example](.env.example) para todas las opciones. No se envían los archivos adjuntos al proveedor: solo la intención escrita y un resumen de los tipos de archivo. Los renders y archivos permanecen en la computadora.

## Salidas locales

- Videos terminados: `out/`
- Estado y planes de cada trabajo: `jobs/`
- Archivos subidos: `public/uploads/`

Esos directorios están excluidos de Git.

## Arquitectura

```text
app/                  interfaz para usuarios
director/             planificación, render, QA y servidor
src/templates/auto/   composición autónoma
src/presets/          estilos, dimensiones y safe zones
scripts/setup.mjs     instalación reproducible
scripts/doctor.mjs    diagnóstico del entorno
```

## Publicar tu fork

Antes de publicar:

```bash
npm run check
git status
```

Este proyecto deriva de `highvalue-llc/ai-video-studio`. Conservá el archivo [LICENSE](LICENSE) y los avisos aplicables. Remotion puede requerir una licencia comercial según su uso; revisá sus términos antes de ofrecer renderizado como servicio.
