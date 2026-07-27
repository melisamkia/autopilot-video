import type {UserRequest, VideoFormat, VideoPlan, VideoScene} from "./types";
import type {PlatformTarget} from "../src/presets/safeZones";

const VIDEO_TYPES = new Set(["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"]);

const compact = (value: string, max: number): string => {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

const withoutInstruction = (prompt: string): string =>
  prompt
    .replace(/^(cre[aá]|crear|haz|hacé|hace|quiero|necesito|edit[aá]|make|create)\s+(me\s+)?/i, "")
    .replace(/^(un|una|el|la)?\s*(video|reel|short|tiktok|anuncio|clip|presentaci[oó]n)\s*(claro|din[aá]mico|profesional|corto|premium)?\s*(sobre|para|de)?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();

const chooseFormat = (text: string, hasVideo: boolean): VideoFormat => {
  if (/\b(youtube|horizontal|landscape|presentaci[oó]n|curso largo)\b/i.test(text)) return "landscape";
  if (/\b(linkedin|cuadrad[oa]|square|post)\b/i.test(text)) return "square";
  if (/\b(tiktok|reel|short|historia|story|vertical)\b/i.test(text)) return "vertical";
  return hasVideo && /\bpodcast\b/i.test(text) ? "vertical" : "vertical";
};

const choosePlatform = (text: string, format: VideoFormat): PlatformTarget => {
  if (/\btiktok\b/i.test(text)) return "tiktok";
  if (/\b(instagram|reel)\b/i.test(text)) return "instagram_reel";
  if (/\b(youtube\s*short|shorts?)\b/i.test(text)) return "youtube_short";
  if (/\blinkedin\b/i.test(text)) return "linkedin";
  if (/\byoutube\b/i.test(text)) return "youtube";
  if (format === "square") return "generic_square";
  if (format === "landscape") return "generic_landscape";
  return "generic_vertical";
};

const choosePalette = (text: string): Pick<VideoPlan, "accentColor" | "backgroundColors" | "mood"> => {
  if (/\b(lujo|premium|elegante|cinem[aá]tico|cinematic)\b/i.test(text)) {
    return {accentColor: "#e7c66b", backgroundColors: ["#08090c", "#161821", "#0b0c10"], mood: "cinematic"};
  }
  if (/\b(salud|bienestar|natural|calma|warm|c[aá]lido)\b/i.test(text)) {
    return {accentColor: "#ff8f70", backgroundColors: ["#241712", "#40231c", "#17100d"], mood: "warm"};
  }
  if (/\b(empresa|profesional|linkedin|datos|corporativo)\b/i.test(text)) {
    return {accentColor: "#4ea1ff", backgroundColors: ["#07111f", "#102844", "#091623"], mood: "clean"};
  }
  return {accentColor: "#a78bfa", backgroundColors: ["#090814", "#20133b", "#0d1026"], mood: "bold"};
};

const makeScenes = (prompt: string, title: string, cta: string): VideoScene[] => {
  const parts = withoutInstruction(prompt)
    .split(/[.!?\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const idea = compact(parts[0] || title, 88);
  const support = compact(parts.slice(1).join(" ") || "Una idea clara, visual y lista para compartir.", 150);

  return [
    {eyebrow: "MIRÁ ESTO", title: compact(title, 58), body: compact(idea, 100), durationSeconds: 4, kind: "hook", metric: "", items: []},
    {eyebrow: "LA IDEA", title: compact(idea, 64), body: support, durationSeconds: 6, kind: "statement", metric: "", items: []},
    {eyebrow: "POR QUÉ IMPORTA", title: "Una diferencia que se nota.", body: compact(support, 125), durationSeconds: 6, kind: "metric", metric: "1 cambio", items: []},
    {eyebrow: "SIGUIENTE PASO", title: compact(cta, 64), body: "Todo listo para pasar de la idea a la acción.", durationSeconds: 4, kind: "cta", metric: "", items: []},
  ];
};

export const createPlan = (id: string, request: UserRequest): VideoPlan => {
  const prompt = request.prompt.trim() || "Convertí este material en un video claro, dinámico y profesional.";
  const sourceVideo = request.assets.find((asset) => VIDEO_TYPES.has(asset.mimeType));
  const format = chooseFormat(prompt, Boolean(sourceVideo));
  const platform = choosePlatform(prompt, format);
  const palette = choosePalette(prompt);
  const cleaned = withoutInstruction(prompt);
  const title = compact(
    cleaned.split(/[.!?\n:]/)[0] || (sourceVideo ? "La mejor versión de tu historia" : "Una idea que merece verse"),
    58,
  );
  const cta = /\b(vend|curso|producto|compr|reserv|lanz)\b/i.test(prompt)
    ? "Descubrilo ahora"
    : /\b(segu|follow|redes|tiktok|instagram)\b/i.test(prompt)
      ? "Seguinos para ver más"
      : "Compartí esta idea";

  let engine: VideoPlan["engine"] = "remotion";
  const decisions: string[] = [];
  if (sourceVideo) {
    engine = /\b(3d|gr[aá]fic|animaci[oó]n|efecto|cinem[aá]tico|visual)\b/i.test(prompt) ? "hybrid" : "remotion";
    decisions.push("Material real detectado: se prioriza edición, ritmo y legibilidad.");
  } else if (/\b(producto|lanzamiento|web|sitio|3d|gr[aá]fic|datos|mapa|motion|logo)\b/i.test(prompt)) {
    engine = "hyperframes";
    decisions.push("La idea se beneficia de motion graphics y composición HTML avanzada.");
  } else {
    decisions.push("Formato social directo: se prioriza un template estable y rápido.");
  }

  const compositionId = sourceVideo
    ? /\bpodcast|clip\b/i.test(prompt)
      ? "PodcastClip"
      : "TalkingHeadEdit"
    : format === "square"
      ? "AutoSquare"
      : format === "landscape"
        ? "AutoLandscape"
        : "AutoVertical";

  decisions.push(`Formato ${format} elegido automáticamente.`);
  decisions.push("Subtítulos, contraste y zonas seguras se validan antes de entregar.");

  return {
    id,
    prompt,
    engine,
    fallbackEngine: "remotion",
    format,
    platform,
    fps: 30,
    durationSeconds: sourceVideo ? 30 : 20,
    compositionId,
    title,
    summary: compact(cleaned || prompt, 150),
    cta,
    ...palette,
    scenes: makeScenes(prompt, title, cta),
    sourceVideo,
    decisions,
  };
};

export const repairPlan = (plan: VideoPlan): VideoPlan => ({
  ...plan,
  title: compact(plan.title, 48),
  summary: compact(plan.summary, 110),
  scenes: plan.scenes.map((scene) => ({
    ...scene,
    title: compact(scene.title, 52),
    body: compact(scene.body, 105),
  })),
  decisions: [...plan.decisions, "Se simplificaron textos para mejorar legibilidad dentro de la zona segura."],
});
