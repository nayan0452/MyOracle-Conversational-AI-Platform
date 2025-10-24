import { redirect } from "next/navigation";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import ModelUploadForm from "@/components/model-upload-form";
import SignOutButton from "@/components/sign-out-button";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const models = await prisma.modelRecord.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-4 rounded-3xl bg-white p-8 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">
            Dashboard
          </p>
          <h1 className="text-2xl font-semibold text-zinc-900">
            Welcome back, {session.user.name || session.user.email}
          </h1>
          <p className="text-sm text-zinc-600">
            Upload a GGUF file to spin up a dedicated inference container. For
            now we support a single running model at a time on your machine.
          </p>
        </div>
        <SignOutButton />
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900">Upload a model</h2>
          <p className="mt-2 text-sm text-zinc-600">
            Drop a quantized GGUF file from your local drive. We save the
            checksum and metadata, ready for Docker orchestration in the next
            iteration.
          </p>
          <div className="mt-6">
            <ModelUploadForm />
          </div>
        </div>
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-zinc-50 p-6">
          <h2 className="text-lg font-semibold text-zinc-900">Uploaded models</h2>
          {models.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-600">
              No models yet. Upload a GGUF to initialize your first container.
            </p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-zinc-700">
              {models.map((model) => (
                <li
                  key={model.id}
                  className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-sm"
                >
                  <p className="font-medium text-zinc-900">{model.name}</p>
                  <p className="text-xs text-zinc-500">
                    {model.originalName} · {(model.fileSize / (1024 * 1024)).toFixed(1)} MB
                  </p>
                  <p className="mt-1 truncate text-[11px] text-zinc-400">
                    {model.checksum}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
