import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cypressBin = path.join(rootDir, "node_modules", "cypress", "bin", "cypress");
const env = { ...process.env };
// VS Code / Electron hosts set ELECTRON_RUN_AS_NODE=1, which breaks Cypress's Electron binary.
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(process.execPath, [cypressBin, ...process.argv.slice(2)], {
  cwd: rootDir,
  stdio: "inherit",
  env,
});

child.on("error", (error) => {
  console.error("Failed to start Cypress:", error);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
