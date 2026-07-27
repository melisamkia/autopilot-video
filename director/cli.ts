import crypto from "node:crypto";
import path from "node:path";
import {JobStore} from "./jobs";
import {runJob} from "./pipeline";
import type {VideoJob} from "./types";

const prompt = process.argv.slice(2).join(" ").trim();
if (!prompt) {
  console.error('Uso: npm run auto -- "Creá un reel sobre mi nuevo producto"');
  process.exit(1);
}

const main = async () => {
  const projectRoot = process.cwd();
  const now = new Date().toISOString();
  const job: VideoJob = {
    id: crypto.randomUUID(),
    status: "queued",
    progress: 0,
    message: "Preparando…",
    createdAt: now,
    updatedAt: now,
    request: {prompt, assets: []},
  };
  const result = await runJob(projectRoot, new JobStore(path.join(projectRoot, "jobs")), job);
  if (result.status === "failed") {
    console.error(result.error);
    process.exit(1);
  }
  console.log(result.outputPath);
};

void main();
