import {mkdir, readFile, writeFile} from "node:fs/promises";
import path from "node:path";
import type {VideoJob} from "./types";

export class JobStore {
  private readonly jobs = new Map<string, VideoJob>();

  constructor(private readonly root: string) {}

  async save(job: VideoJob): Promise<void> {
    job.updatedAt = new Date().toISOString();
    this.jobs.set(job.id, job);
    const directory = path.join(this.root, job.id);
    await mkdir(directory, {recursive: true});
    await writeFile(path.join(directory, "job.json"), JSON.stringify(job, null, 2), "utf8");
  }

  async get(id: string): Promise<VideoJob | undefined> {
    const memory = this.jobs.get(id);
    if (memory) return memory;
    try {
      const stored = JSON.parse(await readFile(path.join(this.root, id, "job.json"), "utf8")) as VideoJob;
      this.jobs.set(id, stored);
      return stored;
    } catch {
      return undefined;
    }
  }
}
