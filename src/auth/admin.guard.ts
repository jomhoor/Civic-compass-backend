import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';

/**
 * Operator-only routes. The caller must send `x-admin-token` matching the
 * ADMIN_TOKEN environment variable. With ADMIN_TOKEN unset, every call is refused.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.ADMIN_TOKEN;
    const given = context.switchToHttp().getRequest().headers['x-admin-token'];
    if (!expected || typeof given !== 'string') throw new UnauthorizedException();

    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new UnauthorizedException();
    return true;
  }
}
