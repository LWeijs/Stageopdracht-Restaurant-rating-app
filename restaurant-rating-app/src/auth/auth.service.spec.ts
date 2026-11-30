import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { UsersRepository } from '../users/users.repository.js';
import type { PublicUser } from '../users/public-user.js';

describe('AuthService', () => {
  const hasher = new PasswordHasher({ logN: 10 });
  const user: PublicUser = {
    id: 7,
    username: 'lucas',
    createdAt: new Date('2026-01-01T00:00:00Z'),
  };
  const users = { findCredentials: vi.fn(), updatePasswordHash: vi.fn() };
  const tokens = { issue: vi.fn() };
  let service: AuthService;
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await hasher.hash('correct horse');
  });

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersRepository, useValue: users },
        { provide: PasswordHasher, useValue: hasher },
        { provide: TokenService, useValue: tokens },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  describe('login', () => {
    it('issues an access token for valid credentials', async () => {
      users.findCredentials.mockResolvedValue({ user, passwordHash });
      tokens.issue.mockResolvedValue({
        accessToken: 'jwt-token',
        expiresIn: 3600,
      });

      await expect(service.login('lucas', 'correct horse')).resolves.toEqual({
        accessToken: 'jwt-token',
        tokenType: 'Bearer',
        expiresIn: 3600,
      });
      expect(users.findCredentials).toHaveBeenCalledWith('lucas');
      expect(tokens.issue).toHaveBeenCalledWith('7', { method: 'password' });
    });

    it('rejects a wrong password', async () => {
      users.findCredentials.mockResolvedValue({ user, passwordHash });

      await expect(service.login('lucas', 'wrong')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(tokens.issue).not.toHaveBeenCalled();
    });

    it('rejects an unknown username with the same error as a wrong password', async () => {
      users.findCredentials.mockResolvedValue(null);

      await expect(service.login('nobody', 'correct horse')).rejects.toThrow(
        'Invalid username or password',
      );
      expect(tokens.issue).not.toHaveBeenCalled();
    });
  });
});
