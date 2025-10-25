import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import ChatPanel from "@/components/chat-panel";

export default async function ModelChatPage({ params }) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const resolvedParams = await params;
  const modelId = resolvedParams?.modelId;

  if (!modelId) {
    redirect("/dashboard");
  }

  const model = await prisma.modelRecord.findFirst({
    where: { id: modelId, userId: session.user.id },
  });

  if (!model) {
    redirect("/dashboard");
  }

  const isRunning = model.status === "running" && model.containerPort;

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-4 rounded-3xl bg-white p-8 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">
            Model chat
          </p>
          <h1 className="text-2xl font-semibold text-zinc-900">{model.name}</h1>
          <p className="text-sm text-zinc-600">
            Container status: {model.status}
            {model.containerPort ? ` · port ${model.containerPort}` : ""}
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
        >
          Back to dashboard
        </Link>
      </header>

      {isRunning ? (
        <ChatPanel modelId={model.id} modelName={model.name} />
      ) : (
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-10 text-sm text-zinc-600">
          <p>The container is not running right now.</p>
          <p className="mt-2">
            Return to the dashboard and launch the model before starting a chat.
          </p>
          {model.lastError && (
            <p className="mt-4 text-xs text-red-600" role="alert">
              Last error: {model.lastError}
            </p>
          )}
        </div>
      )}
    </main>
  );
}