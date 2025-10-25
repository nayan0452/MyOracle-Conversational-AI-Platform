import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { stopModelContainer } from "@/lib/docker";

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

  const containerName = makeContainerName(session.user.id, model.id);

  try {
    await stopModelContainer(containerName);
  } catch (error) {
    console.error("Failed to stop container", error);
    return NextResponse.json(
      { error: "Failed to stop container", details: error.message },
      { status: 500 }
    );
  }

  await prisma.modelRecord.update({
    where: { id: model.id },
    data: {
      status: "idle",
      containerId: null,
      containerPort: null,
      lastError: null,
    },
  });

  return NextResponse.json({ success: true });
}
