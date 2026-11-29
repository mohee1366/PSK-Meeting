import 'fastify';
import type { User } from '@prisma/client';

declare module 'fastify' {
  interface FastifyRequest {
    actor: User & {
      sites: { siteId: string }[];
    };
  }
}

export {};
