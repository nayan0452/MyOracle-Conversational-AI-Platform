import Link from "next/link";
import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-2xl space-y-6 rounded-3xl bg-white p-10 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-[0.3em] text-zinc-500">
          MyOracle
        </p>
        <h1 className="text-3xl font-semibold text-zinc-900">
          Run your own conversational AI models without leaving your browser.
        </h1>
        <p className="text-sm leading-6 text-zinc-600">
          Upload a GGUF model, spawn an isolated inference container, and chat
          with it through a focused web console. Start with a single model today
          and expand to multiple deployments when you are ready.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          {session?.user ? (
            <Link
              href="/dashboard"
              className="flex-1 rounded-full bg-zinc-900 px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-zinc-700"
            >
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="flex-1 rounded-full bg-zinc-900 px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-zinc-700"
              >
                Sign in to continue
              </Link>
              <span className="flex-1 rounded-full border border-dashed border-zinc-300 px-6 py-3 text-center text-sm text-zinc-600">
                No account? Create one on the next screen.
              </span>
            </>
          )}
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 text-xs text-zinc-500">
          <p className="font-medium text-zinc-700">Local-only MVP</p>
          <p>
            All model files and state stay on your Mac. Docker containers launch
            on demand with light resource limits so you can iterate safely on an
            M2 Air.
          </p>
        </div>
      </div>
    </main>
  );
}
