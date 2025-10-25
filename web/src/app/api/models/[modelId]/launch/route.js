import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import {
  ensureDockerAvailable,
  launchModelContainer,
} from "@/lib/docker";
import path from "path";

export const runtime = "nodejs";

function makeContainerName(userId, modelId) {
  return `myoracle-${userId}-${modelId}`.toLowerCase();
}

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

  if (model.status === "running") {
    return NextResponse.json({ error: "Model already running" }, { status: 409 });
  }

  const containerName = makeContainerName(session.user.id, model.id);
  const absoluteModelPath = path.resolve(process.cwd(), model.filePath);

  await prisma.modelRecord.update({
    where: { id: model.id },
    data: {
      status: "starting",
      lastError: null,
    },
  });

  try {
    await ensureDockerAvailable();
    const { containerId, port } = await launchModelContainer({
      modelPath: absoluteModelPath,
      containerName,
    });

    await prisma.modelRecord.update({
      where: { id: model.id },
      data: {
        status: "running",
        containerId,
        containerPort: port,
        lastStartedAt: new Date(),
        lastError: null,
      },
    });

    return NextResponse.json({ containerId, port });
  } catch (error) {
    const message =
      error?.code === "ENOENT"
        ? "Model file missing on disk. Re-upload the GGUF file."
        : error.message;

    await prisma.modelRecord.update({
      where: { id: model.id },
      data: {
        status: "error",
        lastError: message,
        containerId: null,
        containerPort: null,
      },
    });

    console.error("Failed to launch container", error);
    return NextResponse.json(
      { error: "Failed to start container", details: message },
      { status: error?.code === "ENOENT" ? 404 : 500 }
    );
  }
}
