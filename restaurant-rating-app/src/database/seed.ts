import { ConflictException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PasswordHasher } from '@nestjs/authentication';
import { AppModule } from '../app.module.js';
import { UsersRepository } from '../users/users.repository.js';
import { RestaurantsService } from '../restaurants/restaurants.service.js';
import { RestaurantStatus } from '../restaurants/restaurant-status.js';
import type { CreateRestaurantDto } from '../restaurants/dto/create-restaurant.dto.js';

const DEMO_USERS: {
  username: string;
  password: string;
  restaurants: CreateRestaurantDto[];
}[] = [
  {
    username: 'test',
    password: 'password123',
    restaurants: [
      {
        name: 'Pizza Roma',
        location: 'Amsterdam',
        cuisine: 'Italian',
        priority: 5,
        note: 'Try the calzone',
      },
      {
        name: 'Sushi Kan',
        location: 'Utrecht',
        cuisine: 'Japanese',
        priority: 3,
      },
      { name: 'De Gouden Lepel', location: 'Leiden', cuisine: 'Dutch' },
      {
        name: 'Taj Mahal',
        location: 'Amsterdam',
        cuisine: 'Indian',
        status: RestaurantStatus.WantToVisitAgain,
      },
      {
        name: 'Burger Barn',
        location: 'Rotterdam',
        cuisine: 'American',
        status: RestaurantStatus.DoNotWantToVisit,
      },
    ],
  },
  {
    username: 'demo',
    password: 'demo1234',
    restaurants: [
      {
        name: 'Pizza Roma',
        location: 'Amsterdam',
        cuisine: 'Italian',
        priority: 2,
      },
      {
        name: 'Le Petit Café',
        location: 'Den Haag',
        cuisine: 'French',
        priority: 4,
      },
    ],
  },
];

const ignoreConflict = (error: unknown) => {
  if (!(error instanceof ConflictException)) throw error;
};

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
const users = app.get(UsersRepository);
const hasher = app.get(PasswordHasher);
const restaurants = app.get(RestaurantsService);

for (const { username, password, restaurants: entries } of DEMO_USERS) {
  await users
    .create(username, await hasher.hash(password))
    .catch(ignoreConflict);
  const credentials = await users.findCredentials(username);
  if (!credentials) throw new Error(`Seed user "${username}" not found`);

  for (const entry of entries) {
    await restaurants.create(credentials.user.id, entry).catch(ignoreConflict);
  }
}

await app.close();
