import { PrismaClient } from '@prisma/client';

// Single shared Prisma instance for the whole server process.
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'warn', 'error'] : ['warn', 'error'],
});

export default prisma;
