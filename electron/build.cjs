const { spawnSync } = require("node:child_process");
const path = require("node:path");

const vitePath = path.join(__dirname, "..", "node_modules", "vite", "bin", "vite.js");
const result = spawnSync(process.execPath, [vitePath, "build"], {
  cwd: path.join(__dirname, ".."),
  env: { ...process.env, BRAINMASH_DESKTOP: "1" },
  stdio: "inherit",
});

if (result.error) throw result.error;
process.exit(result.status ?? 1);
