import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { App } from 'supertest/types.js';
import { UsersRepository } from '../../src/users/users.repository.js';
import type { PublicUser } from '../../src/users/public-user.js';

export interface TestApp {
  app: INestApplication<App>;
  hasher: PasswordHasher;
  createUser(username: string, password?: string): Promise<PublicUser>;
  tokenFor(user: PublicUser): Promise<string>;
  close(): Promise<void>;
}

export async function createTestApp(): Promise<TestApp> {
  const dir = mkdtempSync(join(tmpdir(), 'e2e-'));
  process.env.DATABASE_FILE = join(dir, 'test.db');
  const { AppModule } = await import('../../src/app.module.js');
  const { configureApp } = await import('../../src/app.setup.js');
  const hasher = new PasswordHasher({ logN: 10 });

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PasswordHasher)
    .useValue(hasher)
    .compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();

  return {
    app,
    hasher,
    createUser: async (username, password = 'unused-password') =>
      app.get(UsersRepository).create(username, await hasher.hash(password)),
    tokenFor: async (user) => {
      const { accessToken } = await app
        .get(TokenService)
        .issue(String(user.id));
      return `Bearer ${accessToken}`;
    },
    close: async () => {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
