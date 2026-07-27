# Autopilot Video — agent instructions

## Install and run requests

When a user asks an agent to clone, install, set up, or run this repository:

1. Require Node.js 20 or newer.
2. Run `npm run setup` at the repository root.
3. Run `npm start`.
4. Verify `http://127.0.0.1:4173/health` returns `{"ok":true}`.
5. Keep the local server running and give the user `http://127.0.0.1:4173`.

Do not ask the end user to choose a renderer, aspect ratio, platform, template, or safe zone. The autonomous Director owns those choices.

## Product invariants

- Never display or closely reproduce the user's instruction in the video.
- Keep all text and key content inside the selected platform's safe zone.
- Preserve automatic renderer fallback and post-render quality checks.
- Do not report success until typecheck/build pass and the local health endpoint responds.
- Do not commit generated files under `node_modules/`, `build/`, `out/`, `jobs/`, or `public/uploads/`.

