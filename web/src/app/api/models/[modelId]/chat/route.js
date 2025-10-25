import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request, context) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { params } = context ?? {};
  const resolvedParams = params ? await params : {};
  const modelId = resolvedParams?.modelId;

  if (!modelId) {
    return NextResponse.json({ error: "Missing model id" }, { status: 400 });
  }
  const model = await prisma.modelRecord.findFirst({
    where: { id: modelId, userId: session.user.id },
  });

  if (!model) {
    return NextResponse.json({ error: "Model not found" }, { status: 404 });
  }

  if (model.status !== "running" || !model.containerPort) {
    return NextResponse.json({ error: "Model is not running" }, { status: 409 });
  }

  let payload;

  try {
    payload = await request.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const prompt = payload?.prompt;
  const maxTokens = payload?.n_predict ?? 256;

  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  const endpoint = `http://127.0.0.1:${model.containerPort}/completion`;

  try {
    const llamaResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        n_predict: maxTokens,
        stream: false,
      }),
    });

    if (!llamaResponse.ok) {
      const errorBody = await llamaResponse.text();
      throw new Error(
        `llama.cpp server error (${llamaResponse.status}): ${errorBody}`
      );
    }

    const data = await llamaResponse.json();

    return NextResponse.json({
      response: data?.content ?? data,
      raw: data,
    });
  } catch (error) {
    const cause = error.cause || error;
    const isConnectionIssue =
      cause?.code === "ECONNREFUSED" || cause?.code === "ECONNRESET";
    const message = isConnectionIssue
      ? "Model container is not reachable. It may still be starting or has stopped."
      : error.message;

    console.error("Chat relay error", error);
    await prisma.modelRecord.update({
      where: { id: model.id },
      data: {
        status: isConnectionIssue ? "starting" : "error",
        lastError: message,
      },
    });

    return NextResponse.json(
      { error: "Failed to query model", details: message },
      { status: 502 }
    );
  }
}
