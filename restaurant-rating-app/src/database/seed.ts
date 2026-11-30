import { NestFactory } from '@nestjs/core';
import { PasswordHasher } from '@nestjs/authentication';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module.js';
import { UsersRepository } from '../users/users.repository.js';
import { RestaurantsService } from '../restaurants/restaurants.service.js';
import { RestaurantStatus } from '../restaurants/restaurant-status.js';
import { VisitsService } from '../visits/visits.service.js';
import type { CreateRestaurantDto } from '../restaurants/dto/create-restaurant.dto.js';
import type { CreateVisitDto } from '../visits/dto/create-visit.dto.js';

interface SeedRestaurant extends CreateRestaurantDto {
  visits?: CreateVisitDto[];
}

interface SeedUser {
  username: string;
  password: string;
  restaurants: SeedRestaurant[];
}

const DEMO_USERS: SeedUser[] = [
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
      {
        name: 'De Gouden Lepel',
        location: 'Leiden',
        cuisine: 'Dutch',
      },
      {
        name: 'Le Petit Café',
        location: 'Den Haag',
        cuisine: 'French',
        priority: 1,
        note: 'Only open on weekends',
      },
      {
        name: 'Taj Mahal',
        location: 'Amsterdam',
        cuisine: 'Indian',
        status: RestaurantStatus.WantToVisitAgain,
        note: 'Book a table, it gets busy',
        visits: [
          {
            visitedAt: '2026-03-14T19:30:00.000Z',
            rating: 4,
            note: 'Great butter chicken',
          },
          {
            visitedAt: '2026-06-02T18:45:00.000Z',
            rating: 5,
            note: 'Even better the second time',
          },
          { visitedAt: '2026-09-20T20:00:00.000Z' },
        ],
      },
      {
        name: 'El Toro',
        location: 'Rotterdam',
        cuisine: 'Spanish',
        status: RestaurantStatus.WantToVisitAgain,
        visits: [
          {
            visitedAt: '2026-08-08T19:00:00.000Z',
            rating: 4,
            note: 'Lovely tapas, a bit pricey',
          },
        ],
      },
      {
        name: 'Burger Barn',
        location: 'Rotterdam',
        cuisine: 'American',
        status: RestaurantStatus.DoNotWantToVisit,
        visits: [
          {
            visitedAt: '2026-05-10T13:00:00.000Z',
            rating: 2,
            note: 'Cold fries, slow service',
          },
          {
            visitedAt: '2026-07-01T12:30:00.000Z',
            rating: 1,
            note: 'Gave it a second chance. Never again',
          },
        ],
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
        status: RestaurantStatus.WantToVisitAgain,
        visits: [
          {
            visitedAt: '2026-04-18T19:00:00.000Z',
            rating: 3,
            note: 'Decent, nothing special',
          },
        ],
      },
      {
        name: 'Sushi Kan',
        location: 'Utrecht',
        cuisine: 'Japanese',
        priority: 4,
      },
      {
        name: 'Pho Saigon',
        location: 'Groningen',
        cuisine: 'Vietnamese',
        priority: 2,
      },
    ],
  },
];

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
await app.get(DataSource).synchronize(true);

const users = app.get(UsersRepository);
const hasher = app.get(PasswordHasher);
const restaurants = app.get(RestaurantsService);
const visits = app.get(VisitsService);

for (const { username, password, restaurants: entries } of DEMO_USERS) {
  const user = await users.create(username, await hasher.hash(password));

  for (const { visits: entryVisits = [], ...restaurant } of entries) {
    const entry = await restaurants.create(user.id, restaurant);
    for (const visit of entryVisits) {
      await visits.create(user.id, entry.id, visit);
    }
  }
}

await app.close();
