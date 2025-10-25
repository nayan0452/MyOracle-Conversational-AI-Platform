ALTER TABLE "ModelRecord" ADD COLUMN "lastStartedAt" DATETIME;
ALTER TABLE "ModelRecord" ADD COLUMN "containerId" TEXT;
ALTER TABLE "ModelRecord" ADD COLUMN "containerPort" INTEGER;
ALTER TABLE "ModelRecord" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'idle';
ALTER TABLE "ModelRecord" ADD COLUMN "lastError" TEXT;
