import { Request } from 'express';

export class RequestUtil {
  private static firstHeader(req: Request, name: string): string | undefined {
    const raw = req.headers[name];
    const value = Array.isArray(raw) ? raw[0] : raw;
    return value?.split(',')[0]?.trim() || undefined;
  }

  /** Public origin of the site, honouring reverse-proxy headers. */
  public static resolveBaseUrl(req: Request): string {
    const protocol =
      RequestUtil.firstHeader(req, 'x-forwarded-proto') ||
      req.protocol ||
      'http';
    const host = RequestUtil.resolveHost(req);
    return `${protocol}://${host}`;
  }

  public static resolveHost(req: Request): string {
    const host =
      RequestUtil.firstHeader(req, 'x-forwarded-host') ||
      req.get('host') ||
      'localhost';
    // Only allow characters valid in a host[:port] to avoid header injection.
    return /^[a-z0-9.\-:[\]]+$/i.test(host) ? host : 'localhost';
  }
}
