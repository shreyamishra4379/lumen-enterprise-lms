const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const logs = path.join(root, "logs");

fs.mkdirSync(logs, { recursive: true });

function run(name, cwd, command) {
  const log = path.join(logs, `${name}.dev.log`);
  const err = path.join(logs, `${name}.dev.err.log`);
  const child = spawn(`${command} > "${log}" 2> "${err}"`, {
    cwd: path.join(root, cwd),
    shell: true,
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });

  child.unref();
  console.log(`${name} started with launcher pid ${child.pid}`);
  console.log(`  stdout: ${log}`);
  console.log(`  stderr: ${err}`);
}

const target = process.argv[2] ?? "all";

if (target === "all" || target === "backend") {
  run("backend", "backend", "npm start");
}

if (target === "all" || target === "frontend") {
  run("frontend", "frontend", "npm run dev -- --host 127.0.0.1 --port 5173");
}
