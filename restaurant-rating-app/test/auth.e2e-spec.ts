import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import type { App } from 'supertest/types.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  const dir = mkdtempSync(join(tmpdir(), 'auth-e2e-'));
  const hasher = new PasswordHasher({ logN: 10 });

  beforeAll(async () => {
    process.env.DATABASE_FILE = join(dir, 'test.db');
    const { AppModule } = await import('../src/app.module.js');
    const { configureApp } = await import('../src/app.setup.js');
    const { UsersRepository } = await import('../src/users/users.repository.js');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(hasher)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    await app.get(UsersRepository).create('lucas', await hasher.hash('correct horse'));
  });

  afterAll(async () => {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const login = (body: object) => request(app.getHttpServer()).post('/auth/login').send(body);

  describe('POST /auth/login', () => {
    it('returns a bearer token for valid credentials', async () => {
      const res = await login({ username: 'lucas', password: 'correct horse' }).expect(200);

      expect(res.body).toEqual({
        accessToken: expect.any(String),
        tokenType: 'Bearer',
        expiresIn: expect.any(Number),
      });
    });

    it('answers 401 for a wrong password', async () => {
      const res = await login({ username: 'lucas', password: 'wrong' }).expect(401);

      expect(res.body.message).toBe('Invalid username or password');
    });

    it('answers 401 with the same message for an unknown user', async () => {
      const res = await login({ username: 'nobody', password: 'correct horse' }).expect(401);

      expect(res.body.message).toBe('Invalid username or password');
    });

    it('answers 400 for a missing password', async () => {
      await login({ username: 'lucas' }).expect(400);
    });

    it('answers 400 for unknown fields', async () => {
      await login({ username: 'lucas', password: 'correct horse', admin: true }).expect(400);
    });
  });

  describe('GET /auth/me', () => {
    it('returns the user for a valid token', async () => {
      const { body } = await login({ username: 'lucas', password: 'correct horse' }).expect(200);

      const res = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${body.accessToken}`)
        .expect(200);

      expect(res.body).toEqual({ id: expect.any(Number), username: 'lucas', createdAt: expect.any(String) });
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('answers 401 without a token', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);
    });

    it('answers 401 for a forged token', async () => {
      await request(app.getHttpServer()).get('/auth/me').set('Authorization', 'Bearer not.a.jwt').expect(401);
    });
  });
});
