import { execFile } from "child_process";
import { promisify } from "util";
import net from "net";
import fs from "fs/promises";
import path from "path";

const execFileAsync = promisify(execFile);

const DEFAULT_IMAGE = process.env.LLAMA_DOCKER_IMAGE || "ghcr.io/ggerganov/llama.cpp:server";
const DEFAULT_CONTAINER_PORT = 8080;
const DEFAULT_THREADS = process.env.LLAMA_SERVER_THREADS || "4";
const DEFAULT_CTX = process.env.LLAMA_SERVER_CONTEXT || "4096";
const DEFAULT_PLATFORM =
  process.env.LLAMA_DOCKER_PLATFORM ||
  (process.platform === "darwin" && process.arch === "arm64" ? "linux/amd64" : undefined);
const HEALTHCHECK_RETRIES = Number(process.env.LLAMA_SERVER_HEALTH_RETRIES || 60);
const HEALTHCHECK_DELAY_MS = Number(process.env.LLAMA_SERVER_HEALTH_DELAY_MS || 1000);
const HEALTHCHECK_TIMEOUT_MS = Number(process.env.LLAMA_SERVER_HEALTH_TIMEOUT_MS || 2500);
const HEALTHCHECK_PATH = process.env.LLAMA_SERVER_HEALTH_PATH || "/health";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runDockerCommand(args, options = {}) {
  try {
    const { stdout } = await execFileAsync("docker", args, options);
    return stdout.trim();
  } catch (error) {
    const stderr = error.stderr?.toString().trim();
    const message = stderr || error.message || "Docker command failed";
    const wrapped = new Error(message);
    wrapped.cause = error;
    throw wrapped;
  }
}

export async function ensureDockerAvailable() {
  await runDockerCommand(["info"], { timeout: 4000 });
}

async function waitForPortAvailability(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => {
      server.close(() => resolve(false));
    });
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, "127.0.0.1");
  });
}

export async function findAvailablePort(start = 5001, end = 5999, exclude = new Set()) {
  for (let port = start; port <= end; port += 1) {
    if (exclude.has(port)) {
      continue;
    }
    if (await waitForPortAvailability(port)) {
      return port;
    }
  }
  throw new Error("No available port found in range 5001-5999");
}

export async function ensureModelFile(modelPath) {
  const absolute = path.resolve(modelPath);
  await fs.access(absolute);
  return absolute;
}

async function waitForServerReady(containerName, port) {
  for (let attempt = 0; attempt < HEALTHCHECK_RETRIES; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), HEALTHCHECK_TIMEOUT_MS);
      const response = await fetch(`http://127.0.0.1:${port}${HEALTHCHECK_PATH}`, {
        method: "GET",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.status < 500) {
        return;
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        // swallow and retry
      }
    }

    await sleep(HEALTHCHECK_DELAY_MS);
  }

  const running = await containerStatus(containerName).catch(() => false);
  if (!running) {
    throw new Error("Container exited before becoming ready");
  }

  throw new Error("Container started but did not become ready in time");
}

export async function launchModelContainer({
  modelPath,
  containerName,
  image = DEFAULT_IMAGE,
  gpuLayers = process.env.LLAMA_SERVER_GPU_LAYERS || "0",
  threads = DEFAULT_THREADS,
  ctxSize = DEFAULT_CTX,
}) {
  const absolutePath = await ensureModelFile(modelPath);
  const triedPorts = new Set();
  const maxAttempts = 10;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const port = await findAvailablePort(5001, 5999, triedPorts);

    const args = [
      "run",
      "-d",
      "--rm",
      "--name",
      containerName,
    ];

    if (DEFAULT_PLATFORM) {
      args.push("--platform", DEFAULT_PLATFORM);
    }

    args.push(
      "-p",
      `${port}:${DEFAULT_CONTAINER_PORT}`,
      "-v",
      `${absolutePath}:/models/model.gguf:ro`,
      image,
      "--model",
      "/models/model.gguf",
      "--host",
      "0.0.0.0",
      "--port",
      String(DEFAULT_CONTAINER_PORT),
      "--n-gpu-layers",
      String(gpuLayers),
      "--threads",
      String(threads),
      "--ctx-size",
      String(ctxSize)
    );

    let containerId = null;

    try {
      containerId = await runDockerCommand(args);
      await waitForServerReady(containerName, port);
      return { containerId, port };
    } catch (error) {
      if (containerId) {
        try {
          await stopModelContainer(containerName);
        } catch (stopError) {
          // ignore secondary failure
        }
      }

      const message = error.message || "";
      if (message.includes("port is already allocated") || message.includes("address already in use")) {
        triedPorts.add(port);
        continue;
      }

      throw error;
    }
  }

  throw new Error("Failed to allocate a free port for the container");
}

export async function stopModelContainer(containerName) {
  try {
    await runDockerCommand(["stop", containerName]);
  } catch (error) {
    if (!/No such container/i.test(error.message)) {
      throw error;
    }
  }
}

export async function containerStatus(containerName) {
  const result = await runDockerCommand([
    "ps",
    "-a",
    "-q",
    "--filter",
    `name=${containerName}`,
  ]);
  return result.length > 0;
}
