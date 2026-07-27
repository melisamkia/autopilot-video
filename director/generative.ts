import {spawn} from "node:child_process";
import {access, mkdir, readFile, writeFile} from "node:fs/promises";
import path from "node:path";
import type {UserRequest, VideoPlan} from "./types";
import {
  defaultPlatformForFormat,
  formatForPlatform,
  type PlatformTarget,
} from "../src/presets/safeZones";

interface GeneratedPlan {
  title: string;
  summary: string;
  cta: string;
  format: VideoPlan["format"];
  platform: VideoPlan["platform"];
  engine: VideoPlan["engine"];
  mood: VideoPlan["mood"];
  accentColor: string;
  backgroundColors: [string, string, string];
  scenes: VideoPlan["scenes"];
}

const CODEX_APP_BINARY = "/Applications/ChatGPT.app/Contents/Resources/codex";

type AiProvider = {kind: "codex" | "claude"; executable: string};

const commandSucceeds = (command: string, args: string[]): Promise<boolean> =>
  new Promise((resolve) => {
    const child = spawn(command, args, {stdio: "ignore"});
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });

const codexReady = (command: string): Promise<boolean> =>
  commandSucceeds(command, ["login", "status"]);

const claudeReady = (command: string): Promise<boolean> =>
  commandSucceeds(command, ["auth", "status"]);

const provider = async (): Promise<AiProvider> => {
  const requested = process.env.AUTOPILOT_AI_PROVIDER?.toLowerCase();
  if (requested === "claude") {
    if (await claudeReady(process.env.AUTOPILOT_CLAUDE_BIN || "claude")) {
      return {kind: "claude", executable: process.env.AUTOPILOT_CLAUDE_BIN || "claude"};
    }
    throw new Error("AUTOPILOT_AI_PROVIDER=claude, pero Claude Code no está instalado o autenticado.");
  }
  if (requested === "codex" && (await codexReady(process.env.AUTOPILOT_CODEX_BIN || "codex"))) {
    return {kind: "codex", executable: process.env.AUTOPILOT_CODEX_BIN || "codex"};
  }
  if (process.env.AUTOPILOT_CODEX_BIN && (await codexReady(process.env.AUTOPILOT_CODEX_BIN))) {
    return {kind: "codex", executable: process.env.AUTOPILOT_CODEX_BIN};
  }
  try {
    await access(CODEX_APP_BINARY);
    if (await codexReady(CODEX_APP_BINARY)) return {kind: "codex", executable: CODEX_APP_BINARY};
  } catch {}
  if (await codexReady("codex")) return {kind: "codex", executable: "codex"};
  if (await claudeReady(process.env.AUTOPILOT_CLAUDE_BIN || "claude")) {
    return {kind: "claude", executable: process.env.AUTOPILOT_CLAUDE_BIN || "claude"};
  }
  throw new Error(
    "Autopilot necesita una sesión autenticada de Codex CLI o Claude Code. Instalá uno, iniciá sesión y ejecutá npm run doctor.",
  );
};

const run = (command: string, args: string[], cwd: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ["ignore", "ignore", "pipe"],
      env: process.env,
    });
    let error = "";
    child.stderr.on("data", (chunk) => {
      error += String(chunk);
      if (error.length > 8_000) error = error.slice(-8_000);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(error || `El Director terminó con código ${code}`));
    });
  });

const runAndCapture = (command: string, args: string[], cwd: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    });
    let output = "";
    let error = "";
    child.stdout.on("data", (chunk) => (output += String(chunk)));
    child.stderr.on("data", (chunk) => (error += String(chunk)));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(output);
      else reject(new Error(error || `El Director terminó con código ${code}`));
    });
  });

const normalizeDurations = (scenes: VideoPlan["scenes"], target = 20): VideoPlan["scenes"] => {
  const total = scenes.reduce((sum, scene) => sum + scene.durationSeconds, 0) || target;
  const normalized = scenes.map((scene) => ({
    ...scene,
    durationSeconds: Math.max(3, Math.round((scene.durationSeconds / total) * target * 10) / 10),
  }));
  const difference = target - normalized.reduce((sum, scene) => sum + scene.durationSeconds, 0);
  normalized[normalized.length - 1].durationSeconds += difference;
  return normalized;
};

const compositionFor = (
  format: VideoPlan["format"],
  sourceVideo: VideoPlan["sourceVideo"],
  prompt: string,
): VideoPlan["compositionId"] => {
  if (sourceVideo) return /\bpodcast|clip\b/i.test(prompt) ? "PodcastClip" : "TalkingHeadEdit";
  if (format === "square") return "AutoSquare";
  if (format === "landscape") return "AutoLandscape";
  return "AutoVertical";
};

const explicitPlatform = (prompt: string): PlatformTarget | undefined => {
  if (/\btiktok\b/i.test(prompt)) return "tiktok";
  if (/\b(instagram|reel)\b/i.test(prompt)) return "instagram_reel";
  if (/\b(youtube\s*short|shorts?)\b/i.test(prompt)) return "youtube_short";
  if (/\blinkedin\b/i.test(prompt)) return "linkedin";
  if (/\byoutube\b/i.test(prompt)) return "youtube";
  return undefined;
};

const platformFor = (
  generated: GeneratedPlan,
  prompt: string,
  format: VideoPlan["format"],
): PlatformTarget => {
  const explicit = explicitPlatform(prompt);
  if (explicit) return explicit;
  if (formatForPlatform(generated.platform) === format) return generated.platform;
  return defaultPlatformForFormat(format);
};

const buildPrompt = (request: UserRequest): string => {
  const assetSummary = request.assets.length
    ? `${request.assets.length} archivo(s): ${request.assets.map((asset) => asset.mimeType.split("/")[0]).join(", ")}.`
    : "No hay material adjunto; la pieza debe funcionar con motion graphics y tipografía.";
  return `
Sos el Director creativo senior de un editor de video completamente autónomo.

Convertí la intención del usuario en un guion audiovisual original y publicable.
INTENCIÓN: ${request.prompt || "Crear la mejor versión posible del material adjunto."}
MATERIAL DISPONIBLE: ${assetSummary}

Reglas no negociables:
- Jamás copies, parafrasees ni muestres la instrucción del usuario dentro del video.
- Escribí el contenido final que verá la audiencia, no notas de producción.
- Cada escena debe comunicar información nueva y tener una función narrativa clara.
- El primer segundo necesita un hook específico, no una frase genérica.
- Evitá frases vacías como "menos ruido, más impacto", "el futuro es ahora" o "llevá tu idea al siguiente nivel".
- Si faltan datos concretos, no inventes cifras ni testimonios. Usá un concepto visual sin afirmar hechos falsos.
- Elegí entre 4 y 5 escenas y variá sus kinds. No uses solo statements.
- Para kind=list, completá items. Para kind=metric, usá metric solo si es un dato provisto o una cantidad estructural como "3 pasos".
- body describe el mensaje final de la escena; no incluyas instrucciones como "mostrar", "aparece" o "la cámara".
- Todos los backgroundColors deben ser oscuros para asegurar contraste; accentColor puede ser brillante.
- Español rioplatense natural. Textos breves, específicos y legibles en móvil.
- Elegí platform según el destino explícito: TikTok=tiktok, reel/Instagram=instagram_reel, Short=youtube_short, LinkedIn=linkedin y YouTube horizontal=youtube. Si no se menciona destino, usá el generic que corresponda al format.
- format y platform deben ser compatibles: las tres plataformas sociales cortas son verticales, LinkedIn es square y YouTube es landscape.
- Todo texto y contenido clave se compondrá dentro de la safe zone de platform. Mantené títulos breves para que no invadan la interfaz.
- Elegí HyperFrames para motion graphics puros y Remotion para footage, captions o edición.
- Devolvé únicamente el objeto que cumple el schema.
`.trim();
};

export const createGenerativePlan = async (
  projectRoot: string,
  id: string,
  request: UserRequest,
): Promise<VideoPlan> => {
  const directory = path.join(projectRoot, "jobs", id);
  const outputPath = path.join(directory, "creative-plan.json");
  const schemaPath = path.join(projectRoot, "director", "creative-plan.schema.json");
  await mkdir(directory, {recursive: true});
  const ai = await provider();
  if (ai.kind === "codex") {
    const modelArgs = process.env.AUTOPILOT_MODEL
      ? ["--model", process.env.AUTOPILOT_MODEL]
      : [];
    await run(
      ai.executable,
      [
      "exec",
      ...modelArgs,
      "--sandbox",
      "read-only",
      "--ephemeral",
      "--ignore-user-config",
      "--ignore-rules",
      "--skip-git-repo-check",
      "--output-schema",
      schemaPath,
      "--output-last-message",
      outputPath,
      "--color",
      "never",
      buildPrompt(request),
      ],
      projectRoot,
    );
  } else {
    const schema = await readFile(schemaPath, "utf8");
    const modelArgs = process.env.AUTOPILOT_MODEL
      ? ["--model", process.env.AUTOPILOT_MODEL]
      : [];
    const raw = await runAndCapture(
      ai.executable,
      [
        "--print",
        "--output-format",
        "json",
        "--json-schema",
        schema,
        "--tools",
        "",
        "--no-session-persistence",
        ...modelArgs,
        buildPrompt(request),
      ],
      projectRoot,
    );
    const envelope = JSON.parse(raw) as {
      structured_output?: GeneratedPlan;
      result?: string | GeneratedPlan;
    };
    const structured =
      envelope.structured_output ??
      (typeof envelope.result === "string"
        ? (JSON.parse(envelope.result) as GeneratedPlan)
        : envelope.result);
    if (!structured) throw new Error("Claude Code no devolvió un plan estructurado.");
    await writeFile(outputPath, JSON.stringify(structured), "utf8");
  }
  const generated = JSON.parse(await readFile(outputPath, "utf8")) as GeneratedPlan;
  if (!generated.scenes?.length || !generated.title || !generated.cta) {
    throw new Error("El Director no produjo un plan audiovisual válido.");
  }

  const sourceVideo = request.assets.find((asset) => asset.mimeType.startsWith("video/"));
  const scenes = normalizeDurations(generated.scenes);
  const requestedPlatform = explicitPlatform(request.prompt);
  const format = requestedPlatform
    ? formatForPlatform(requestedPlatform)
    : generated.format;
  const platform = platformFor(generated, request.prompt, format);
  const needsHtmlMotion =
    !sourceVideo &&
    /\b(3d|three\.?js|shader|mapa|map|gr[aá]fico de datos|chart|lottie|sitio web|website tour)\b/i.test(
      request.prompt,
    );
  const selectedEngine: VideoPlan["engine"] = sourceVideo
    ? generated.engine === "hyperframes"
      ? "hybrid"
      : "remotion"
    : needsHtmlMotion
      ? "hyperframes"
      : "remotion";
  return {
    id,
    prompt: request.prompt,
    engine: selectedEngine,
    fallbackEngine: "remotion",
    format,
    platform,
    fps: 30,
    durationSeconds: 20,
    compositionId: compositionFor(format, sourceVideo, request.prompt),
    title: generated.title,
    summary: generated.summary,
    cta: generated.cta,
    accentColor: generated.accentColor,
    backgroundColors: generated.backgroundColors,
    mood: generated.mood,
    scenes,
    sourceVideo,
    decisions: [
      "Guion y dirección visual generados desde la intención, sin mostrar el prompt.",
      `Destino ${platform}, formato ${format} y motor ${selectedEngine} elegidos por el Director.`,
      "Texto y contenido clave protegidos por la zona segura específica de la plataforma.",
      "Cada escena usa una función narrativa y un layout visual específico.",
    ],
  };
};
