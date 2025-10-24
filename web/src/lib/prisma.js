import { PrismaClient } from "@prisma/client";
import path from "path";

const resolveSqliteUrl = (databaseUrl) => {
  if (!databaseUrl?.startsWith("file:")) {
    return databaseUrl;
  }

  const prefix = "file:";
  const [pathPart = "", queryPart] = databaseUrl.slice(prefix.length).split("?");

  if (!pathPart || path.isAbsolute(pathPart)) {
    return databaseUrl;
  }

  const normalized = path.join(process.cwd(), pathPart);
  return `${prefix}${normalized}${queryPart ? `?${queryPart}` : ""}`;
};

if (process.env.DATABASE_URL) {
  process.env.DATABASE_URL = resolveSqliteUrl(process.env.DATABASE_URL);
}

const globalForPrisma = globalThis;

const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
