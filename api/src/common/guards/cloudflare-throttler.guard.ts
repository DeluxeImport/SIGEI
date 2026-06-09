import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

type ProxyRequest = {
  headers: Record<string, string | string[] | undefined>;
  ip: string;
};

/**
 * Rate limiting que usa la IP REAL del cliente cuando la app está detrás de
 * Cloudflare / un reverse proxy. Sin esto, todas las peticiones parecerían venir
 * de la IP del proxy y el límite se aplicaría mal (o no se aplicaría).
 *
 * Orden de preferencia: `CF-Connecting-IP` (Cloudflare) → primer `X-Forwarded-For`
 * → `req.ip` (conexión directa).
 */
@Injectable()
export class CloudflareThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: ProxyRequest): Promise<string> {
    const header = (name: string): string | undefined => {
      const v = req.headers[name];
      return Array.isArray(v) ? v[0] : v;
    };
    const cf = header('cf-connecting-ip');
    const xff = header('x-forwarded-for')?.split(',')[0]?.trim();
    return cf || xff || req.ip;
  }
}
