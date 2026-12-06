import { Request } from 'express';

/**
 * Resolves the client IP using Express's `req.ip`, which respects the
 * configured `trust proxy` setting and prevents client-controlled
 * `X-Forwarded-For` spoofing.
 */
export function getRequestIp(req: Request): string | null {
  return req.ip ?? req.socket.remoteAddress ?? null;
}
