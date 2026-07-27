#!/usr/bin/env node
import {spawnSync} from "node:child_process";
import {existsSync} from "node:fs";

const checks = [];
const major = Number(process.versions.node.split(".")[0]);
checks.push({
  name: "Node.js 20+",
  ok: major >= 20,
  detail: `v${process.versions.node}`,
});

const commandWorks = (command, args = ["--version"]) => {
  const result = spawnSync(command, args, {encoding: "utf8"});
  return result.status === 0;
};

const codexApp = "/Applications/ChatGPT.app/Contents/Resources/codex";
const codexCommand = process.env.AUTOPILOT_CODEX_BIN || "codex";
const claudeCommand = process.env.AUTOPILOT_CLAUDE_BIN || "claude";
const hasCodex = commandWorks(codexCommand, ["login", "status"])
  || (existsSync(codexApp) && commandWorks(codexApp, ["login", "status"]));
const hasClaude = commandWorks(claudeCommand, ["auth", "status"]);
checks.push({
  name: "Director con IA",
  ok: hasCodex || hasClaude,
  detail: hasCodex
    ? "Codex instalado y autenticado"
    : hasClaude
      ? "Claude Code instalado y autenticado"
      : "Falta iniciar sesión en Codex CLI o Claude Code",
});

checks.push({
  name: "Dependencias",
  ok: existsSync("node_modules/remotion") && existsSync("node_modules/hyperframes"),
  detail: existsSync("node_modules") ? "instaladas" : "todavía no instaladas",
});

for (const check of checks) {
  console.log(`${check.ok ? "✓" : "✗"} ${check.name}: ${check.detail}`);
}

if (checks.some((check) => !check.ok)) {
  process.exitCode = 1;
} else {
  console.log("\nAutopilot Video está listo.");
}
