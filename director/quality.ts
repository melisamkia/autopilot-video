import {spawn} from "node:child_process";
import {stat} from "node:fs/promises";
import type {QualityCheck, QualityReport, VideoPlan} from "./types";
import {formatForPlatform, getSafeZone, SAFE_ZONES} from "../src/presets/safeZones";

const run = (command: string, args: string[], cwd: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {cwd, stdio: ["ignore", "pipe", "pipe"]});
    let output = "";
    let error = "";
    child.stdout.on("data", (chunk) => (output += String(chunk)));
    child.stderr.on("data", (chunk) => (error += String(chunk)));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(output) : reject(new Error(error || `Exit ${code}`))));
  });

export const inspectOutput = async (
  projectRoot: string,
  outputPath: string,
  plan: VideoPlan,
): Promise<QualityReport> => {
  const checks: QualityCheck[] = [];
  try {
    const info = await stat(outputPath);
    checks.push({name: "Archivo final", passed: info.size > 100_000, detail: `${Math.round(info.size / 1024)} KB`});
  } catch {
    checks.push({name: "Archivo final", passed: false, detail: "No se generó el archivo."});
  }

  const textFits = plan.title.length <= 58 && plan.scenes.every((scene) => scene.title.length <= 64 && scene.body.length <= 150);
  checks.push({
    name: "Legibilidad",
    passed: textFits,
    detail: textFits ? "Textos dentro de límites seguros." : "Hay textos demasiado largos.",
  });

  const safeZone = getSafeZone(plan.platform);
  const safeZoneKnown = Object.prototype.hasOwnProperty.call(SAFE_ZONES, plan.platform);
  const safeWidth =
    (plan.format === "landscape" ? 1920 : 1080) - safeZone.left - safeZone.right;
  const safeHeight =
    (plan.format === "vertical" ? 1920 : 1080) - safeZone.top - safeZone.bottom;
  const platformMatchesFormat = formatForPlatform(plan.platform) === plan.format;
  const safeZoneValid =
    safeZoneKnown && platformMatchesFormat && safeWidth >= 700 && safeHeight >= 700;
  checks.push({
    name: "Safe zone",
    passed: safeZoneValid,
    detail: safeZoneValid
      ? `${plan.platform}: área protegida ${safeWidth}×${safeHeight}px; texto y CTA contenidos.`
      : "No existe una zona segura válida para este destino.",
  });

  const promptText = plan.prompt.toLocaleLowerCase().replace(/\s+/g, " ").trim();
  const visibleText = plan.scenes
    .flatMap((scene) => [scene.eyebrow, scene.title, scene.body])
    .join(" ")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ");
  const promptLeaked = promptText.length > 30 && visibleText.includes(promptText);
  checks.push({
    name: "Guion original",
    passed: !promptLeaked,
    detail: promptLeaked ? "La instrucción del usuario apareció en pantalla." : "El contenido es una pieza final, no una copia del prompt.",
  });

  const visualKinds = new Set(plan.scenes.map((scene) => scene.kind)).size;
  checks.push({
    name: "Variedad visual",
    passed: visualKinds >= 3,
    detail: `${visualKinds} estructuras de escena diferentes.`,
  });

  try {
    const raw = await run(
      "npx",
      ["remotion", "ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", outputPath],
      projectRoot,
    );
    const probe = JSON.parse(raw) as {streams?: Array<{codec_type?: string; width?: number; height?: number}>; format?: {duration?: string}};
    const video = probe.streams?.find((stream) => stream.codec_type === "video");
    const duration = Number(probe.format?.duration || 0);
    checks.push({name: "Video válido", passed: Boolean(video && duration > 1), detail: `${video?.width || 0}×${video?.height || 0}, ${duration.toFixed(1)}s`});
    const portraitExpected = plan.format === "vertical";
    const aspectOk = video
      ? portraitExpected
        ? Number(video.height) > Number(video.width)
        : plan.format === "square"
          ? Math.abs(Number(video.width) - Number(video.height)) < 4
          : Number(video.width) > Number(video.height)
      : false;
    checks.push({name: "Formato", passed: aspectOk, detail: aspectOk ? "Relación de aspecto correcta." : "Relación de aspecto inesperada."});
  } catch (error) {
    checks.push({name: "Video válido", passed: false, detail: error instanceof Error ? error.message.slice(0, 120) : "No se pudo inspeccionar."});
  }

  const passedCount = checks.filter((check) => check.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  return {passed: checks.every((check) => check.passed), score, checks};
};
