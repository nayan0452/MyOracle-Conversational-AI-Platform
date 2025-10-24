import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { mkdir, stat, writeFile } from "fs/promises";
import path from "path";
import { createHash } from "crypto";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 1024 * 1024 * 1024; // 1 GiB limit suited for local testing

async function ensureStorageDir(directoryPath) {
  try {
    await stat(directoryPath);
  } catch (error) {
    if (error.code === "ENOENT") {
      await mkdir(directoryPath, { recursive: true });
    } else {
      throw error;
    }
  }
}

export async function POST(request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const displayName = formData.get("name");

  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "Upload a GGUF file" }, { status: 400 });
  }

  if (!file.name?.toLowerCase().endsWith(".gguf")) {
    return NextResponse.json(
      { error: "Only GGUF model files are supported right now" },
      { status: 415 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.byteLength > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File exceeds the 1 GiB limit for the local runner" },
      { status: 413 }
    );
  }

  const checksum = createHash("sha256").update(buffer).digest("hex");

  const existingModel = await prisma.modelRecord.findFirst({
    where: {
      userId: session.user.id,
      checksum,
    },
  });

  if (existingModel) {
    return NextResponse.json(
      { error: "Model already uploaded", modelId: existingModel.id },
      { status: 409 }
    );
  }

  const baseDir = path.join(process.cwd(), "storage", "models", session.user.id);
  await ensureStorageDir(baseDir);

  const storedFileName = `${checksum}.gguf`;
  const storedFilePath = path.join(baseDir, storedFileName);
  await writeFile(storedFilePath, buffer);

  const record = await prisma.modelRecord.create({
    data: {
      userId: session.user.id,
      name: displayName?.trim() || file.name.replace(/\.gguf$/i, ""),
      originalName: file.name,
      filePath: path.relative(process.cwd(), storedFilePath),
      fileSize: buffer.byteLength,
      checksum,
    },
  });

  return NextResponse.json(
    {
      model: {
        id: record.id,
        name: record.name,
        filePath: record.filePath,
        fileSize: record.fileSize,
      },
    },
    { status: 201 }
  );
}
