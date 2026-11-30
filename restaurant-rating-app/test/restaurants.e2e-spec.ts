import request from 'supertest';
import { createTestApp, type TestApp } from './utils/test-app.js';

describe('Restaurants (e2e)', () => {
  let t: TestApp;
  let alice: string;
  let bob: string;

  beforeAll(async () => {
    t = await createTestApp();
    alice = await t.tokenFor(await t.createUser('alice'));
    bob = await t.tokenFor(await t.createUser('bob'));
  });

  afterAll(() => t.close());

  const api = () => request(t.app.getHttpServer());
  const add = (token: string, body: object) =>
    api().post('/restaurants').set('Authorization', token).send(body);

  describe('POST /restaurants', () => {
    it('creates an entry with the restaurant and defaults', async () => {
      const res = await add(alice, {
        name: 'Pizza Roma',
        location: 'Amsterdam',
        cuisine: 'Italian',
      }).expect(201);

      expect(res.body).toEqual({
        id: expect.any(Number),
        restaurant: {
          id: expect.any(Number),
          name: 'Pizza Roma',
          location: 'Amsterdam',
          cuisine: 'Italian',
        },
        note: null,
        priority: null,
        status: 'want_to_visit',
        averageRating: null,
        createdAt: expect.any(String),
      });
    });

    it('stores note, priority and status', async () => {
      const res = await add(alice, {
        name: 'Sushi Kan',
        location: 'Utrecht',
        note: 'Ask for the omakase',
        priority: 4,
        status: 'want_to_visit_again',
      }).expect(201);

      expect(res.body).toMatchObject({
        restaurant: { name: 'Sushi Kan', location: 'Utrecht', cuisine: null },
        note: 'Ask for the omakase',
        priority: 4,
        status: 'want_to_visit_again',
      });
    });

    it('reuses an existing restaurant for another user', async () => {
      const first = await add(bob, {
        name: 'Shared Place',
        location: 'Leiden',
      }).expect(201);
      const second = await add(alice, {
        name: 'Shared Place',
        location: 'Leiden',
      }).expect(201);

      expect(second.body.restaurant.id).toBe(first.body.restaurant.id);
      expect(second.body.id).not.toBe(first.body.id);
    });

    it('treats the same name in another location as a different restaurant', async () => {
      const a = await add(alice, { name: 'Twin', location: 'Delft' }).expect(
        201,
      );
      const b = await add(alice, { name: 'Twin', location: 'Haarlem' }).expect(
        201,
      );

      expect(b.body.restaurant.id).not.toBe(a.body.restaurant.id);
    });

    it('answers 409 when the user already added the restaurant', async () => {
      await add(bob, { name: 'Twice', location: 'Gouda' }).expect(201);
      await add(bob, { name: 'Twice', location: 'Gouda' }).expect(409);
    });

    it.each([
      [{ location: 'Amsterdam' }],
      [{ name: 'X' }],
      [{ name: '', location: 'Amsterdam' }],
      [{ name: 'X', location: 'Amsterdam', priority: 0 }],
      [{ name: 'X', location: 'Amsterdam', priority: 6 }],
      [{ name: 'X', location: 'Amsterdam', priority: 2.5 }],
      [{ name: 'X', location: 'Amsterdam', status: 'maybe' }],
      [{ name: 'X', location: 'Amsterdam', userId: 1 }],
    ])('answers 400 for %j', async (body) => {
      await add(alice, body).expect(400);
    });

    it('answers 401 without a token', async () => {
      await api()
        .post('/restaurants')
        .send({ name: 'X', location: 'Y' })
        .expect(401);
    });
  });

  describe('GET /restaurants', () => {
    it('returns only the caller’s entries', async () => {
      const carol = await t.tokenFor(await t.createUser('carol'));
      await add(carol, { name: 'Carol One', location: 'Breda' }).expect(201);
      await add(carol, { name: 'Carol Two', location: 'Breda' }).expect(201);

      const res = await api()
        .get('/restaurants')
        .set('Authorization', carol)
        .expect(200);

      expect(
        res.body.map(
          (e: { restaurant: { name: string } }) => e.restaurant.name,
        ),
      ).toEqual(['Carol One', 'Carol Two']);
      expect(res.body[0]).toHaveProperty('averageRating', null);
    });

    it('answers 401 without a token', async () => {
      await api().get('/restaurants').expect(401);
    });
  });

  describe('GET /restaurants/want-to-visit', () => {
    it('returns want-to-visit entries sorted by priority, highest first, unprioritised last', async () => {
      const dave = await t.tokenFor(await t.createUser('dave'));
      await add(dave, { name: 'Low', location: 'Zwolle', priority: 1 }).expect(
        201,
      );
      await add(dave, { name: 'None', location: 'Zwolle' }).expect(201);
      await add(dave, { name: 'High', location: 'Zwolle', priority: 5 }).expect(
        201,
      );
      await add(dave, {
        name: 'Again',
        location: 'Zwolle',
        priority: 5,
        status: 'want_to_visit_again',
      }).expect(201);
      await add(dave, {
        name: 'Never',
        location: 'Zwolle',
        priority: 5,
        status: 'do_not_want_to_visit',
      }).expect(201);

      const res = await api()
        .get('/restaurants/want-to-visit')
        .set('Authorization', dave)
        .expect(200);

      expect(
        res.body.map(
          (e: { restaurant: { name: string } }) => e.restaurant.name,
        ),
      ).toEqual(['High', 'Low', 'None']);
    });
  });

  describe('GET /restaurants/:id', () => {
    it('returns the caller’s entry', async () => {
      const { body } = await add(alice, {
        name: 'Findable',
        location: 'Assen',
      }).expect(201);

      const res = await api()
        .get(`/restaurants/${body.id}`)
        .set('Authorization', alice)
        .expect(200);

      expect(res.body).toEqual(body);
    });

    it('answers 404 for another user’s entry', async () => {
      const { body } = await add(alice, {
        name: 'Private',
        location: 'Assen',
      }).expect(201);

      await api()
        .get(`/restaurants/${body.id}`)
        .set('Authorization', bob)
        .expect(404);
    });

    it('answers 404 for an unknown id', async () => {
      await api()
        .get('/restaurants/999999')
        .set('Authorization', alice)
        .expect(404);
    });

    it('answers 400 for a non-numeric id', async () => {
      await api()
        .get('/restaurants/abc')
        .set('Authorization', alice)
        .expect(400);
    });
  });

  describe('PATCH /restaurants/:id', () => {
    it('updates status, note and priority', async () => {
      const { body } = await add(alice, {
        name: 'Changeable',
        location: 'Emmen',
        priority: 2,
      }).expect(201);

      const res = await api()
        .patch(`/restaurants/${body.id}`)
        .set('Authorization', alice)
        .send({ status: 'do_not_want_to_visit', note: 'Too loud', priority: 3 })
        .expect(200);

      expect(res.body).toMatchObject({
        id: body.id,
        status: 'do_not_want_to_visit',
        note: 'Too loud',
        priority: 3,
      });
    });

    it('clears note and priority with null', async () => {
      const { body } = await add(alice, {
        name: 'Clearable',
        location: 'Emmen',
        note: 'x',
        priority: 2,
      }).expect(201);

      const res = await api()
        .patch(`/restaurants/${body.id}`)
        .set('Authorization', alice)
        .send({ note: null, priority: null })
        .expect(200);

      expect(res.body).toMatchObject({
        note: null,
        priority: null,
        status: 'want_to_visit',
      });
    });

    it('answers 400 for a null status', async () => {
      const { body } = await add(alice, {
        name: 'NullStatus',
        location: 'Emmen',
      }).expect(201);

      await api()
        .patch(`/restaurants/${body.id}`)
        .set('Authorization', alice)
        .send({ status: null })
        .expect(400);
    });

    it('answers 404 for another user’s entry and leaves it unchanged', async () => {
      const { body } = await add(alice, {
        name: 'NotYours',
        location: 'Emmen',
      }).expect(201);

      await api()
        .patch(`/restaurants/${body.id}`)
        .set('Authorization', bob)
        .send({ note: 'hacked' })
        .expect(404);
      const res = await api()
        .get(`/restaurants/${body.id}`)
        .set('Authorization', alice)
        .expect(200);
      expect(res.body.note).toBeNull();
    });
  });

  describe('averageRating', () => {
    it('averages the user’s rated visits and ignores unrated ones', async () => {
      const erin = await t.tokenFor(await t.createUser('erin'));
      const { body: entry } = await add(erin, {
        name: 'Rated',
        location: 'Venlo',
      }).expect(201);
      const { body: unrated } = await add(erin, {
        name: 'Unrated',
        location: 'Venlo',
      }).expect(201);
      const visit = (entryId: number, body: object) =>
        api()
          .post(`/restaurants/${entryId}/visits`)
          .set('Authorization', erin)
          .send(body)
          .expect(201);
      await visit(entry.id, { rating: 4 });
      await visit(entry.id, { rating: 5 });
      await visit(entry.id, { note: 'no rating this time' });
      await visit(unrated.id, {});

      const list = await api()
        .get('/restaurants')
        .set('Authorization', erin)
        .expect(200);
      const one = await api()
        .get(`/restaurants/${entry.id}`)
        .set('Authorization', erin)
        .expect(200);

      expect(
        list.body.map((e: { averageRating: number | null }) => e.averageRating),
      ).toEqual([4.5, null]);
      expect(one.body.averageRating).toBe(4.5);
    });

    it('rounds to two decimals', async () => {
      const frank = await t.tokenFor(await t.createUser('frank'));
      const { body: entry } = await add(frank, {
        name: 'Thirds',
        location: 'Venlo',
      }).expect(201);
      for (const rating of [4, 4, 5]) {
        await api()
          .post(`/restaurants/${entry.id}/visits`)
          .set('Authorization', frank)
          .send({ rating })
          .expect(201);
      }

      const res = await api()
        .get(`/restaurants/${entry.id}`)
        .set('Authorization', frank)
        .expect(200);

      expect(res.body.averageRating).toBe(4.33);
    });
  });
});
