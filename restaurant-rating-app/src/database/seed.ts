import { ConflictException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PasswordHasher } from '@nestjs/authentication';
import { AppModule } from '../app.module.js';
import { UsersRepository } from '../users/users.repository.js';

const DEMO_USERS = [
  { username: 'test', password: 'password123' },
  { username: 'demo', password: 'demo1234' },
];

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
const users = app.get(UsersRepository);
const hasher = app.get(PasswordHasher);

for (const { username, password } of DEMO_USERS) {
  await users.create(username, await hasher.hash(password)).catch((error: unknown) => {
    if (!(error instanceof ConflictException)) throw error;
  });
}

await app.close();
