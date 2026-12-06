import { UnauthorizedException } from '@nestjs/common';
import { AdminGuard } from './admin.guard';
import { coarsenDimensions } from '../compass/compass.service';

function ctx(headers: Record<string, string>) {
  return { switchToHttp: () => ({ getRequest: () => ({ headers }) }) } as any;
}

describe('AdminGuard', () => {
  const guard = new AdminGuard();
  const saved = process.env.ADMIN_TOKEN;
  afterEach(() => {
    process.env.ADMIN_TOKEN = saved;
  });

  it('refuses everything when ADMIN_TOKEN is unset', () => {
    delete process.env.ADMIN_TOKEN;
    expect(() => guard.canActivate(ctx({ 'x-admin-token': '' }))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(ctx({}))).toThrow(UnauthorizedException);
  });

  it('refuses a missing or wrong token', () => {
    process.env.ADMIN_TOKEN = 'correct-token';
    expect(() => guard.canActivate(ctx({}))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(ctx({ 'x-admin-token': 'wrong-token!' }))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(ctx({ 'x-admin-token': 'short' }))).toThrow(UnauthorizedException);
  });

  it('allows the right token', () => {
    process.env.ADMIN_TOKEN = 'correct-token';
    expect(guard.canActivate(ctx({ 'x-admin-token': 'correct-token' }))).toBe(true);
  });
});

describe('coarsenDimensions', () => {
  it('rounds each axis to the nearest 0.5', () => {
    expect(coarsenDimensions({ economy: 0.73, governance: -0.2, society: -0.26, justice: 1 })).toEqual({
      economy: 0.5,
      governance: -0,
      society: -0.5,
      justice: 1,
    });
  });
});
