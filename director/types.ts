export type RenderEngine = "remotion" | "hyperframes" | "hybrid";
export type VideoFormat = "vertical" | "square" | "landscape";
export type {PlatformTarget} from "../src/presets/safeZones";
import type {PlatformTarget} from "../src/presets/safeZones";
export type JobStatus =
  | "queued"
  | "analyzing"
  | "planning"
  | "rendering"
  | "reviewing"
  | "repairing"
  | "completed"
  | "failed";

export interface UploadedAsset {
  absolutePath: string;
  publicPath: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface UserRequest {
  prompt: string;
  assets: UploadedAsset[];
}

export interface VideoScene {
  eyebrow: string;
  title: string;
  body: string;
  durationSeconds: number;
  kind: "hook" | "statement" | "metric" | "list" | "quote" | "cta";
  metric: string;
  items: string[];
}

export interface VideoPlan {
  id: string;
  prompt: string;
  engine: RenderEngine;
  fallbackEngine: Exclude<RenderEngine, "hybrid">;
  format: VideoFormat;
  platform: PlatformTarget;
  fps: 30;
  durationSeconds: number;
  compositionId: "AutoVertical" | "AutoSquare" | "AutoLandscape" | "TalkingHeadEdit" | "PodcastClip";
  title: string;
  summary: string;
  cta: string;
  accentColor: string;
  backgroundColors: [string, string, string];
  mood: "bold" | "clean" | "warm" | "cinematic";
  scenes: VideoScene[];
  sourceVideo?: UploadedAsset;
  decisions: string[];
}

export interface QualityCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface QualityReport {
  passed: boolean;
  score: number;
  checks: QualityCheck[];
}

export interface VideoJob {
  id: string;
  status: JobStatus;
  progress: number;
  message: string;
  createdAt: string;
  updatedAt: string;
  request: UserRequest;
  plan?: VideoPlan;
  quality?: QualityReport;
  outputPath?: string;
  outputUrl?: string;
  error?: string;
}
