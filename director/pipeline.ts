import path from "node:path";
import {repairPlan} from "./director";
import {createGenerativePlan} from "./generative";
import {JobStore} from "./jobs";
import {inspectOutput} from "./quality";
import {renderWithHyperframes, renderWithRemotion} from "./renderers";
import type {VideoJob, VideoPlan} from "./types";

const publicJob = (job: VideoJob): VideoJob => job;

export const runJob = async (
  projectRoot: string,
  store: JobStore,
  job: VideoJob,
): Promise<VideoJob> => {
  const update = async (status: VideoJob["status"], progress: number, message: string) => {
    job.status = status;
    job.progress = progress;
    job.message = message;
    await store.save(job);
  };

  try {
    await update("analyzing", 12, "Analizando el material y detectando la intención…");
    await update("planning", 25, "El Director está escribiendo un guion y una propuesta visual original…");
    let plan = await createGenerativePlan(projectRoot, job.id, job.request);
    job.plan = plan;
    await store.save(job);

    const outputPath = path.join(projectRoot, "out", `${job.id}.mp4`);
    const render = async (currentPlan: VideoPlan) => {
      const progress = (detail: string) => {
        job.message = detail ? `Creando el video… ${detail}` : "Creando el video…";
        void store.save(job);
      };
      if (currentPlan.engine === "hyperframes") {
        try {
          await renderWithHyperframes(projectRoot, currentPlan, outputPath, progress);
          return;
        } catch {
          currentPlan.decisions.push("HyperFrames no completó el render; se aplicó el motor de respaldo.");
          currentPlan.engine = "remotion";
        }
      }
      if (currentPlan.engine === "hybrid") {
        currentPlan.decisions.push("El primer MVP compone el material con Remotion y reserva HyperFrames para overlays posteriores.");
      }
      await renderWithRemotion(projectRoot, currentPlan, outputPath, progress);
    };

    await update("rendering", 48, "Creando el video con el mejor motor disponible…");
    await render(plan);
    await update("reviewing", 82, "Revisando imagen, formato y legibilidad…");
    let quality = await inspectOutput(projectRoot, outputPath, plan);

    if (!quality.passed && quality.checks.some((check) => check.name === "Legibilidad" && !check.passed)) {
      await update("repairing", 88, "Mejorando textos y generando una versión más clara…");
      plan = repairPlan(plan);
      job.plan = plan;
      await render(plan);
      quality = await inspectOutput(projectRoot, outputPath, plan);
    }

    job.quality = quality;
    job.outputPath = outputPath;
    job.outputUrl = `/outputs/${job.id}.mp4`;
    await update("completed", 100, quality.passed ? "Tu video está listo." : "Video creado con observaciones menores.");
    return publicJob(job);
  } catch (error) {
    job.error = error instanceof Error ? error.message : "Error desconocido";
    await update("failed", 100, "No pudimos completar este video.");
    return publicJob(job);
  }
};
