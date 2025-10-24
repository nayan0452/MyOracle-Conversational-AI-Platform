"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ModelUploadForm() {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (event) => {
    const chosen = event.target.files?.[0];
    setFile(chosen ?? null);
    setError("");
    setMessage("");

    if (chosen && !chosen.name.toLowerCase().endsWith(".gguf")) {
      setError("Please select a GGUF model file");
      setFile(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!file) {
      setError("Select a GGUF file before uploading");
      return;
    }

    setIsUploading(true);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (name) {
        formData.append("name", name);
      }

      const response = await fetch("/api/models/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error ?? "Upload failed");
      }

      setMessage("Model uploaded. Container launcher coming soon.");
      setFile(null);
      setName("");
      router.refresh();
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700" htmlFor="model-file">
          GGUF file
        </label>
        <input
          id="model-file"
          type="file"
          accept=".gguf"
          onChange={handleFileChange}
          className="block w-full cursor-pointer rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-zinc-700 file:mr-4 file:rounded-md file:border-0 file:bg-zinc-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
        />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700" htmlFor="model-name">
          Display name (optional)
        </label>
        <input
          id="model-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="llama-2-7b-chat"
          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm shadow-sm focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-300"
        />
      </div>

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="text-sm text-emerald-600">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={isUploading}
        className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isUploading ? "Uploading..." : "Upload model"}
      </button>
    </form>
  );
}
