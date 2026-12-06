import { ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { AuthController } from './auth.controller';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('AuthController GET user/:id', () => {
  const authService = { getUserById: jest.fn(async (id: string) => ({ id })) };
  const controller = new AuthController(authService as any);

  beforeEach(() => authService.getUserById.mockClear());

  it('requires a login', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, AuthController.prototype.getUser);
    expect(guards).toContain(JwtAuthGuard);
  });

  it('returns the caller their own record', async () => {
    await expect(controller.getUser({ user: { userId: 'u1' } }, 'u1')).resolves.toEqual({ id: 'u1' });
  });

  it("refuses another user's record without looking it up", async () => {
    await expect(controller.getUser({ user: { userId: 'u1' } }, 'u2')).rejects.toBeInstanceOf(ForbiddenException);
    expect(authService.getUserById).not.toHaveBeenCalled();
  });
});
