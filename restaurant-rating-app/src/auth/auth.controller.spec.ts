import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import type { PublicUser } from '../users/public-user.js';

describe('AuthController', () => {
  const service = { login: vi.fn() };
  let controller: AuthController;

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: service }],
    }).compile();
    controller = moduleRef.get(AuthController);
  });

  describe('POST /auth/login', () => {
    it('returns the token from the service', async () => {
      const token = {
        accessToken: 'jwt-token',
        tokenType: 'Bearer' as const,
        expiresIn: 3600,
      };
      service.login.mockResolvedValue(token);

      await expect(
        controller.login({ username: 'lucas', password: 'secret' }),
      ).resolves.toEqual(token);
      expect(service.login).toHaveBeenCalledWith('lucas', 'secret');
    });

    it('propagates invalid credentials', async () => {
      service.login.mockRejectedValue(
        new UnauthorizedException('Invalid username or password'),
      );

      await expect(
        controller.login({ username: 'lucas', password: 'nope' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('GET /auth/me', () => {
    it('returns the signed-in user without sensitive fields', () => {
      const user: PublicUser = {
        id: 1,
        username: 'lucas',
        createdAt: new Date('2026-01-01T00:00:00Z'),
      };

      expect(controller.me(user)).toEqual({
        id: 1,
        username: 'lucas',
        createdAt: '2026-01-01T00:00:00.000Z',
      });
    });
  });
});
