import { redirect } from "next/navigation";
import { auth } from "@/auth";
import LoginForm from "@/components/login-form";

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-3xl space-y-10 rounded-3xl bg-white p-10 shadow-sm">
        <div className="space-y-3">
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-zinc-500">
            Welcome back
          </p>
          <h1 className="text-3xl font-semibold text-zinc-900">
            Sign in or create your workspace
          </h1>
          <p className="text-sm text-zinc-600">
            Use a single account to manage your model uploads and chat sessions.
            We start with local storage and will add cloud integrations later.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
