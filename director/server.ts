import crypto from "node:crypto";
import {mkdir} from "node:fs/promises";
import path from "node:path";
import express from "express";
import multer from "multer";
import {JobStore} from "./jobs";
import {runJob} from "./pipeline";
import type {UploadedAsset, VideoJob} from "./types";

const projectRoot = process.cwd();
const uploadRoot = path.join(projectRoot, "public", "uploads");
const jobsRoot = path.join(projectRoot, "jobs");

const safeName = (name: string): string =>
  name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(-100);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadRoot,
    filename: (_request, file, callback) => callback(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName(file.originalname)}`),
  }),
  limits: {fileSize: 2_000_000_000, files: 12},
});

const app = express();
const store = new JobStore(jobsRoot);
app.use(express.json({limit: "2mb"}));
app.use(express.static(path.join(projectRoot, "app")));
app.use("/outputs", express.static(path.join(projectRoot, "out")));

app.post("/api/jobs", upload.array("assets", 12), async (request, response) => {
  const files = (request.files || []) as Express.Multer.File[];
  const prompt = String(request.body.prompt || "").trim();
  if (!prompt && files.length === 0) {
    response.status(400).json({error: "Contanos una idea o subí al menos un archivo."});
    return;
  }

  const id = crypto.randomUUID();
  const assets: UploadedAsset[] = files.map((file) => ({
    absolutePath: file.path,
    publicPath: `uploads/${file.filename}`,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  }));
  const now = new Date().toISOString();
  const job: VideoJob = {
    id,
    status: "queued",
    progress: 2,
    message: "Preparando tu proyecto…",
    createdAt: now,
    updatedAt: now,
    request: {prompt, assets},
  };
  await store.save(job);
  response.status(202).json({id, status: job.status});
  setImmediate(() => void runJob(projectRoot, store, job));
});

app.get("/api/jobs/:id", async (request, response) => {
  const job = await store.get(request.params.id);
  if (!job) {
    response.status(404).json({error: "Proyecto no encontrado."});
    return;
  }
  response.json(job);
});

app.get("/health", (_request, response) => response.json({ok: true}));

const start = async () => {
  await mkdir(uploadRoot, {recursive: true});
  await mkdir(path.join(projectRoot, "out"), {recursive: true});
  const port = Number(process.env.PORT || 4173);
  app.listen(port, "127.0.0.1", () => {
    console.log(`Autopilot Video listo en http://127.0.0.1:${port}`);
  });
};

void start();
