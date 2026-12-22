import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import path from "node:path";

const NEXT_BIN = path.join(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();

    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function runBuild() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [NEXT_BIN, "build"], {
      stdio: "inherit",
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`next build falhou com código ${code}`));
      }
    });
  });
}

function startServer(port) {
  const child = spawn(
    process.execPath,
    [NEXT_BIN, "start", "-H", "127.0.0.1", "-p", String(port)],
    {
      stdio: ["ignore", "pipe", "pipe"],
      detached: process.platform !== "win32",
    },
  );

  let output = "";
  const collect = (chunk) => {
    output = (output + chunk.toString()).slice(-4000);
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);

  return { child, getOutput: () => output };
}

function stopServer(child) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return;
  }

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }

  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}

async function waitForServer(baseUrl, server, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (server.child.exitCode !== null) {
      throw new Error(
        `next start encerrou antes de responder (código ${server.child.exitCode}):\n${server.getOutput()}`,
      );
    }

    try {
      const response = await fetch(`${baseUrl}/pagina-de-health-check`);
      if (response.status < 500) {
        return;
      }
    } catch {
      // servidor ainda subindo
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(
    `Servidor não respondeu em ${timeoutMs}ms:\n${server.getOutput()}`,
  );
}

export default async function setup({ provide }) {
  const port = await getFreePort();

  await runBuild();

  const server = startServer(port);
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await waitForServer(baseUrl, server);
  } catch (error) {
    stopServer(server.child);
    throw error;
  }

  provide("baseUrl", baseUrl);

  return async () => {
    stopServer(server.child);
  };
}
