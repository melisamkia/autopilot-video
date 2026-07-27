import {spawn} from "node:child_process";
import {mkdir, readdir, symlink, writeFile} from "node:fs/promises";
import path from "node:path";
import type {VideoPlan} from "./types";
import {getSafeZone} from "../src/presets/safeZones";

const run = (
  command: string,
  args: string[],
  cwd: string,
  onProgress: (message: string) => void,
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {cwd, env, stdio: ["ignore", "pipe", "pipe"]});
    const consume = (chunk: Buffer) => {
      const lines = String(chunk).trim().split("\n");
      const line = lines[lines.length - 1];
      if (line) onProgress(line.slice(0, 160));
    };
    child.stdout.on("data", consume);
    child.stderr.on("data", consume);
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${command} terminó con código ${code}`))));
  });

const propsFor = (plan: VideoPlan): Record<string, unknown> => {
  if (plan.sourceVideo) {
    return {
      videoSrc: plan.sourceVideo.publicPath,
      showCaptions: false,
      removeSilence: false,
      title: plan.title,
      ctaText: plan.cta,
      clipStartSeconds: 0,
      clipEndSeconds: 30,
      accentColor: plan.accentColor,
    };
  }
  return {
    title: plan.title,
    summary: plan.summary,
    cta: plan.cta,
    accentColor: plan.accentColor,
    backgroundColors: plan.backgroundColors,
    mood: plan.mood,
    scenes: plan.scenes,
    platform: plan.platform,
  };
};

export const renderWithRemotion = async (
  projectRoot: string,
  plan: VideoPlan,
  outputPath: string,
  onProgress: (message: string) => void,
): Promise<void> => {
  await mkdir(path.dirname(outputPath), {recursive: true});
  await run(
    "npx",
    [
      "remotion",
      "render",
      "src/index.ts",
      plan.compositionId,
      outputPath,
      `--props=${JSON.stringify(propsFor(plan))}`,
      "--codec=h264",
      "--crf=18",
      "--log=error",
    ],
    projectRoot,
    onProgress,
  );
};

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const hyperframesHtml = (plan: VideoPlan): string => {
  const [first, second, third] = plan.backgroundColors;
  const dimensions =
    plan.format === "landscape"
      ? {width: 1920, height: 1080}
      : plan.format === "square"
        ? {width: 1080, height: 1080}
        : {width: 1080, height: 1920};
  const sceneLength = plan.durationSeconds / plan.scenes.length;
  const safeZone = getSafeZone(plan.platform);
  const clips = plan.scenes
    .map(
      (scene, index) => `
      <section id="scene-${index + 1}" class="clip scene scene-${index}" data-start="${(index * sceneLength).toFixed(2)}" data-duration="${sceneLength.toFixed(2)}" data-track-index="1">
        <div class="orb"></div>
        <p class="eyebrow">${escapeHtml(scene.eyebrow)}</p>
        <h1>${escapeHtml(scene.title)}</h1>
        <p class="body">${escapeHtml(scene.body)}</p>
      </section>`,
    )
    .join("\n");
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  *{box-sizing:border-box} html,body{margin:0;width:100%;height:100%;overflow:hidden;background:${first};font-family:Inter,Arial,sans-serif;color:white}
  [data-composition-id]{position:relative;width:${dimensions.width}px;height:${dimensions.height}px;overflow:hidden;background:radial-gradient(circle at 75% 18%,${plan.accentColor}55,transparent 28%),linear-gradient(145deg,${first},${second} 52%,${third})}
  .scene{position:absolute;inset:0;padding:${safeZone.top}px ${safeZone.right}px ${safeZone.bottom}px ${safeZone.left}px;display:flex;flex-direction:column;justify-content:center;opacity:0;animation:enter 1s ease forwards}
  .eyebrow{font-size:26px;letter-spacing:8px;font-weight:800;color:${plan.accentColor};margin:0 0 28px}
  h1{font-size:100px;line-height:.94;letter-spacing:-5px;margin:0;max-width:900px;text-wrap:balance}
  .body{font-size:42px;line-height:1.35;color:#ffffffbb;max-width:820px;margin:42px 0 0}
  .orb{position:absolute;width:520px;height:520px;border-radius:50%;right:-180px;top:140px;background:${plan.accentColor}25;filter:blur(18px);border:2px solid ${plan.accentColor}44}
  @keyframes enter{0%{opacity:0;transform:translateY(46px) scale(.98)}18%,82%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-24px)}}
</style>
</head>
<body>
  <main data-composition-id="auto-video" data-no-timeline data-start="0" data-duration="${plan.durationSeconds}" data-width="${dimensions.width}" data-height="${dimensions.height}" data-fps="30">
    ${clips}
  </main>
</body>
</html>`;
};

export const renderWithHyperframes = async (
  projectRoot: string,
  plan: VideoPlan,
  outputPath: string,
  onProgress: (message: string) => void,
): Promise<void> => {
  const workspace = path.join(projectRoot, "jobs", plan.id, "hyperframes");
  await mkdir(workspace, {recursive: true});
  await mkdir(path.dirname(outputPath), {recursive: true});
  await writeFile(path.join(workspace, "index.html"), hyperframesHtml(plan), "utf8");
  const remotionBinaryDirectory = path.join(
    projectRoot,
    "node_modules",
    "@remotion",
    `compositor-${process.platform}-${process.arch}`,
  );
  if (process.platform === "darwin") {
    const libraries = (await readdir(remotionBinaryDirectory)).filter((file) => file.endsWith(".dylib"));
    await Promise.all(
      libraries.map(async (library) => {
        try {
          await symlink(path.join(remotionBinaryDirectory, library), path.join(workspace, library));
        } catch (error) {
          const code = error instanceof Error && "code" in error ? String(error.code) : "";
          if (code !== "EEXIST") throw error;
        }
      }),
    );
  }
  const env = {
    ...process.env,
    PATH: `${remotionBinaryDirectory}${path.delimiter}${process.env.PATH || ""}`,
    ...(process.platform === "darwin"
      ? {
          DYLD_LIBRARY_PATH: `${remotionBinaryDirectory}${path.delimiter}${process.env.DYLD_LIBRARY_PATH || ""}`,
        }
      : {}),
  };
  await run(
    path.join(projectRoot, "node_modules", ".bin", "hyperframes"),
    ["render", "--output", outputPath, "--fps", "30", "--quality", "high"],
    workspace,
    onProgress,
    env,
  );
};
