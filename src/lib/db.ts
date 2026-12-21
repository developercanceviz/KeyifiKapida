// Prisma client singleton (pattern from ShopLamees src/lib/db.ts).
// Plain Postgres connection: works with local Postgres and Neon (use Neon's pooled URL in production).
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
