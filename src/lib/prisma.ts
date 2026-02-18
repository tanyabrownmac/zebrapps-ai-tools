import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const hasDbUrl = Boolean(process.env.DATABASE_URL);

  // #region agent log
  fetch("http://127.0.0.1:7242/ingest/85ae6879-2551-4af4-8730-d4145fa01924", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      location: "src/lib/prisma.ts:createPrismaClient",
      message: "Creating PrismaClient",
      data: {
        hasDbUrl,
        nodeEnv: process.env.NODE_ENV,
      },
      runId: "initial",
      hypothesisId: "H1",
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

