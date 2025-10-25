"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function formatMegabytes(size) {
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ModelControlCard({ model }) {
  const router = useRouter();
  const [status, setStatus] = useState(model.status || "idle");
  const [containerPort, setContainerPort] = useState(model.containerPort);
  const [lastError, setLastError] = useState(model.lastError || "");
  const [isBusy, setIsBusy] = useState(false);

  const handleLaunch = async () => {
    setIsBusy(true);
    setStatus("starting");
    setLastError("");

    try {
      const response = await fetch(`/api/models/${model.id}/launch`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.details || data?.error || "Failed to launch");
      }

      setStatus("running");
      setContainerPort(data.port);
      router.refresh();
    } catch (error) {
      setStatus("error");
      setLastError(error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleStop = async () => {
    setIsBusy(true);

    try {
      const response = await fetch(`/api/models/${model.id}/stop`, {
        method: "POST",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data?.details || data?.error || "Failed to stop");
      }

      setStatus("idle");
      setContainerPort(undefined);
      setLastError("");
      router.refresh();
    } catch (error) {
      setLastError(error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const running = status === "running" && containerPort;

  return (
    <li className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-zinc-900">{model.name}</p>
          <p className="text-xs text-zinc-500">
            {model.originalName} · {formatMegabytes(model.fileSize)}
          </p>
          <p className="mt-1 truncate text-[11px] text-zinc-400">
            {model.checksum}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            status === "running"
              ? "bg-emerald-100 text-emerald-700"
              : status === "error"
                ? "bg-red-100 text-red-700"
                : status === "starting"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-zinc-100 text-zinc-600"
          }`}
        >
          {status.toUpperCase()}
        </span>
      </div>

      {lastError && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {lastError}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {running ? (
          <>
            <button
              type="button"
              onClick={handleStop}
              disabled={isBusy}
              className="rounded-md border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Stop container
            </button>
            <Link
              href={`/chat/${model.id}`}
              className="rounded-md bg-zinc-900 px-3 py-1.5 font-medium text-white transition hover:bg-zinc-700"
            >
              Open chat
            </Link>
            <span className="self-center text-xs text-zinc-500">
              Port {containerPort}
            </span>
          </>
        ) : (
          <button
            type="button"
            onClick={handleLaunch}
            disabled={isBusy}
            className="rounded-md bg-zinc-900 px-3 py-1.5 font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy ? "Starting..." : "Launch container"}
          </button>
        )}
      </div>
    </li>
  );
}
