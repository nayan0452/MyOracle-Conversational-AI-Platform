# MyOracle Conversational AI Platform

Full-stack playground for uploading quantised GGUF models, spinning up isolated `llama.cpp` runners in isolated docker containers , and chatting through a Next.js interface.

---

## 1\. Requirements

| Tool | Notes |
| --- | --- |
| Node.js 18+ | Install via [nvm](https://github.com/nvm-sh/nvm) or your package manager. |
| npm | Bundled with Node. |
| Git | Any recent version. |
| Docker Engine | Required for model containers (CPU-only image). See install below. |
| SQLite CLI (optional) | `sudo apt install sqlite3` for quick inspection. |
| Prisma CLI (optional) | `npm install -g prisma` if you prefer a global binary. |

> **macOS (Apple Silicon):** Docker Desktop works but runs x86 containers under emulation—fine for the default CPU image. GPU acceleration via Metal requires running llama.cpp natively (see notes below).

---

## 2\. First-Time Setup (Linux/macOS)

```
git clone https://github.com/nayan0452/MyOracle-Conversational-AI-Platform
cd MyOracle-Conversational-AI-Platform/web
npm install
```

Create `web/.env`:

```
DATABASE_URL="file:./prisma/dev.db"
AUTH_SECRET="Password1"
AUTH_TRUST_HOST=true
# Optional overrides:
# LLAMA_DOCKER_IMAGE="ghcr.io/ggerganov/llama.cpp:server"
# LLAMA_SERVER_THREADS=4
# LLAMA_SERVER_CONTEXT=4096
```

Generate a secure `AUTH_SECRET`, e.g. `openssl rand -base64 32`.

Apply database migrations(only once when building in a fresh machine):

```
npx prisma migrate deploy
```

Pull the llama.cpp Docker image (after installing Docker):

```
docker pull ghcr.io/ggerganov/llama.cpp:server
```

Launch the dev server:

```
npm run dev
```

Open `http://localhost:3000`, register a user, upload a `.gguf`, launch the container, and start chatting, (multiple users can create therri own containers ) which will be consuming available resources very fast

---

## 3\. Docker Installation (Ubuntu example)

```
sudo apt-get update
sudo apt-get docker.io
```

---

## 4\. Useful Commands

| Task | Command |
| --- | --- |
| Start dev server | `npm run dev` |
| Production build | `npm run build && npm start` |
| Lint | `npm run lint` |
| Apply migrations | `npx prisma migrate deploy` |
| Reset DB (dev) | `rm prisma/dev.db && npx prisma migrate deploy` |
| Inspect DB (CLI) | `sqlite3 prisma/dev.db` |
| Inspect DB (GUI) | `npx prisma studio` (default `http://localhost:5555`) |
| Pull llama.cpp image | `docker pull ghcr.io/ggerganov/llama.cpp:server` |
| View running containers | `docker ps` |
| Stop stuck container | `docker stop <container-id>` |

**Prisma Studio tips**

Studio displays row counts as zero until you open a table. Click `User`, `ModelRecord`, etc., or navigate directly to `http://localhost:5555/User`. Use `Ctrl+C` to stop the Studio process.

---

## 5\. Notes on GPU & Performance

*   The bundled Docker workflow runs the official `ghcr.io/ggerganov/llama.cpp:server` image (CPU-only). On Apple Silicon Docker emulates x86, so expect CPU inference speeds similar to the CLI run you saw.
*   For Metal/GPU acceleration on macOS, build llama.cpp natively (`cmake -DLLAMA_METAL=ON`) and update the orchestration to execute the native `llama-server` binary instead of Docker.
*   On Linux with NVIDIA GPUs, swap to a CUDA-enabled image or build llama.cpp with CUDA before adjusting the launch command.

---

## 6\. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `docker: command not found` | Install Docker (see Section 3) and re-open your shell. |
| `Bind for 0.0.0.0:5001 failed` | Another process uses the port. The launcher now retries automatically; if it persists, `docker ps` + `docker stop <id>` to clear old containers. |
| Container exits immediately | Ensure your GGUF path exists. Upload again or confirm `storage/models/<userId>/checksum.gguf`. |
| Chat endpoint returns 502 | Container still starting or crashed. Check `docker logs <container-id>`, re-launch, or re-upload the model. |
| Prisma Studio shows 0 rows | Click the model name (landing page counters stay at zero). Verify `DATABASE_URL` points to `file:./prisma/dev.db`. |
| `Error querying the database: unable to open the database file` | Make sure the API route runs from the project root (Next API uses `process.cwd()`). Failing uploads can create missing directories; re-upload to regenerate the file. |
| Need a clean slate | `rm -rf storage/models`, `rm prisma/dev.db`, `npx prisma migrate deploy`. |

---

## 7\. Project Structure Overview

```
web/
  prisma/                # Schema + migrations + dev.db
  src/
    app/                 # Next.js App Router routes (pages, API)
    components/          # Client components (forms, chat panel)
    lib/
      docker.js          # Docker orchestration helpers
      prisma.js          # Prisma client singleton
  storage/models/        # Uploaded GGUF files (per-user checksum)
  .env                   # Environment variables (local)
  package.json           # Scripts & dependencies
```

Root also contains `llama.cpp/` (optional reference copy) and this README.

---

## 8\. Keeping Dependencies Current

*   Update Node packages: `npm outdated` → `npm update`.
*   Update Prisma schema/client: edit `prisma/schema.prisma` → `npx prisma migrate dev` (for dev iterations) or `npx prisma generate`.
*   Update Docker image: `docker pull ghcr.io/ggerganov/llama.cpp:server`.

---