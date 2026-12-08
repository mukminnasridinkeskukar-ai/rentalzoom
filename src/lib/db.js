import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;
export const db =
  globalForPrisma.__zrPrisma ||
  new PrismaClient({ log: ["warn", "error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.__zrPrisma = db;
