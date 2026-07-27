#!/usr/bin/env node
import {spawnSync} from "node:child_process";
import {existsSync, mkdirSync} from "node:fs";

const run = (command, args) => {
  console.log(`\n→ ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {stdio: "inherit"});
  if (result.status !== 0) process.exit(result.status || 1);
};

const major = Number(process.versions.node.split(".")[0]);
if (major < 20) {
  console.error(`Autopilot Video requiere Node.js 20 o superior. Versión actual: ${process.version}`);
  process.exit(1);
}

for (const directory of ["jobs", "out", "public/uploads", "public/generated"]) {
  mkdirSync(directory, {recursive: true});
}

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const installCommand = existsSync("package-lock.json") ? "ci" : "install";
run(npm, [installCommand, "--no-fund", "--no-audit"]);
run(npm, ["run", "typecheck"]);
run(npm, ["run", "build"]);
run(process.execPath, ["scripts/doctor.mjs"]);

console.log(`
Autopilot Video quedó instalado.

Iniciá la aplicación:
  npm start

Luego abrí:
  http://127.0.0.1:4173
`);
