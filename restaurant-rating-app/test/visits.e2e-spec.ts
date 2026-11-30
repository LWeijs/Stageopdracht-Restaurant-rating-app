import request from 'supertest';
import { createTestApp, type TestApp } from './utils/test-app.js';

describe('Visits (e2e)', () => {
  let t: TestApp;
  let alice: string;
  let bob: string;
  let aliceEntry: number;
  let bobEntry: number;

  beforeAll(async () => {
    t = await createTestApp();
    alice = await t.tokenFor(await t.createUser('alice'));
    bob = await t.tokenFor(await t.createUser('bob'));
    aliceEntry = (await addEntry(alice, 'Pizza Roma')).id;
    bobEntry = (await addEntry(bob, 'Sushi Kan')).id;
  });

  afterAll(() => t.close());

  const api = () => request(t.app.getHttpServer());
  async function addEntry(
    token: string,
    name: string,
  ): Promise<{ id: number }> {
    const res = await api()
      .post('/restaurants')
      .set('Authorization', token)
      .send({ name, location: 'Amsterdam' });
    expect(res.status).toBe(201);
    return res.body as { id: number };
  }
  const addVisit = (token: string, entryId: number, body: object) =>
    api()
      .post(`/restaurants/${entryId}/visits`)
      .set('Authorization', token)
      .send(body);

  describe('POST /restaurants/:entryId/visits', () => {
    it('creates a visit with a review', async () => {
      const res = await addVisit(alice, aliceEntry, {
        visitedAt: '2026-02-01T19:00:00.000Z',
        rating: 4,
        note: 'Great pizza',
      }).expect(201);

      expect(res.body).toEqual({
        id: expect.any(Number),
        entryId: aliceEntry,
        restaurant: {
          id: expect.any(Number),
          name: 'Pizza Roma',
          location: 'Amsterdam',
          cuisine: null,
        },
        visitedAt: '2026-02-01T19:00:00.000Z',
        rating: 4,
        note: 'Great pizza',
        createdAt: expect.any(String),
      });
    });

    it('creates a visit without a review, dated now', async () => {
      const before = Date.now();

      const res = await addVisit(alice, aliceEntry, {}).expect(201);

      expect(res.body).toMatchObject({ rating: null, note: null });
      expect(new Date(res.body.visitedAt).getTime()).toBeGreaterThanOrEqual(
        before - 1000,
      );
    });

    it('answers 404 for another user’s entry', async () => {
      await addVisit(alice, bobEntry, { rating: 1 }).expect(404);
    });

    it('answers 404 for an unknown entry', async () => {
      await addVisit(alice, 999999, {}).expect(404);
    });

    it('answers 400 for a visit in the future', async () => {
      await addVisit(alice, aliceEntry, {
        visitedAt: '2999-01-01T00:00:00.000Z',
      }).expect(400);
    });

    it.each([
      [{ rating: 0 }],
      [{ rating: 6 }],
      [{ rating: 3.5 }],
      [{ rating: '4' }],
      [{ visitedAt: 'yesterday' }],
      [{ note: 42 }],
      [{ entryId: 1 }],
    ])('answers 400 for %j', async (body) => {
      await addVisit(alice, aliceEntry, body).expect(400);
    });

    it('answers 400 for a non-numeric entry id', async () => {
      await addVisit(alice, Number.NaN, {}).expect(400);
    });

    it('answers 401 without a token', async () => {
      await api()
        .post(`/restaurants/${aliceEntry}/visits`)
        .send({})
        .expect(401);
    });
  });

  describe('GET /visits', () => {
    it('returns only the caller’s visits, most recent first', async () => {
      const carol = await t.tokenFor(await t.createUser('carol'));
      const first = (await addEntry(carol, 'First')).id;
      const second = (await addEntry(carol, 'Second')).id;
      await addVisit(carol, first, {
        visitedAt: '2026-01-01T12:00:00.000Z',
        rating: 3,
      }).expect(201);
      await addVisit(carol, second, {
        visitedAt: '2026-03-01T12:00:00.000Z',
      }).expect(201);
      await addVisit(carol, first, {
        visitedAt: '2026-02-01T12:00:00.000Z',
        note: 'Second time',
      }).expect(201);

      const res = await api()
        .get('/visits')
        .set('Authorization', carol)
        .expect(200);

      expect(
        res.body.map(
          (v: { restaurant: { name: string }; visitedAt: string }) => [
            v.restaurant.name,
            v.visitedAt,
          ],
        ),
      ).toEqual([
        ['Second', '2026-03-01T12:00:00.000Z'],
        ['First', '2026-02-01T12:00:00.000Z'],
        ['First', '2026-01-01T12:00:00.000Z'],
      ]);
    });

    it('answers 401 without a token', async () => {
      await api().get('/visits').expect(401);
    });
  });

  describe('GET /restaurants/:entryId/visits', () => {
    it('returns only the visits of that entry', async () => {
      const dave = await t.tokenFor(await t.createUser('dave'));
      const mine = (await addEntry(dave, 'Mine')).id;
      const other = (await addEntry(dave, 'Other')).id;
      await addVisit(dave, mine, { rating: 5 }).expect(201);
      await addVisit(dave, other, { rating: 1 }).expect(201);

      const res = await api()
        .get(`/restaurants/${mine}/visits`)
        .set('Authorization', dave)
        .expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({ entryId: mine, rating: 5 });
    });

    it('answers 404 for another user’s entry', async () => {
      await api()
        .get(`/restaurants/${bobEntry}/visits`)
        .set('Authorization', alice)
        .expect(404);
    });
  });

  describe('GET /visits/:id', () => {
    it('returns the caller’s visit', async () => {
      const { body } = await addVisit(alice, aliceEntry, { rating: 2 }).expect(
        201,
      );

      const res = await api()
        .get(`/visits/${body.id}`)
        .set('Authorization', alice)
        .expect(200);

      expect(res.body).toEqual(body);
    });

    it('answers 404 for another user’s visit', async () => {
      const { body } = await addVisit(bob, bobEntry, { rating: 2 }).expect(201);

      await api()
        .get(`/visits/${body.id}`)
        .set('Authorization', alice)
        .expect(404);
    });

    it('answers 400 for a non-numeric id', async () => {
      await api().get('/visits/abc').set('Authorization', alice).expect(400);
    });
  });

  describe('PATCH /visits/:id', () => {
    it('adds a review to an existing visit', async () => {
      const { body } = await addVisit(alice, aliceEntry, {}).expect(201);

      const res = await api()
        .patch(`/visits/${body.id}`)
        .set('Authorization', alice)
        .send({ rating: 5, note: 'Even better than expected' })
        .expect(200);

      expect(res.body).toMatchObject({
        id: body.id,
        rating: 5,
        note: 'Even better than expected',
      });
    });

    it('clears the review with null', async () => {
      const { body } = await addVisit(alice, aliceEntry, {
        rating: 3,
        note: 'Meh',
      }).expect(201);

      const res = await api()
        .patch(`/visits/${body.id}`)
        .set('Authorization', alice)
        .send({ rating: null, note: null })
        .expect(200);

      expect(res.body).toMatchObject({ rating: null, note: null });
    });

    it('changes the visit date', async () => {
      const { body } = await addVisit(alice, aliceEntry, {}).expect(201);

      const res = await api()
        .patch(`/visits/${body.id}`)
        .set('Authorization', alice)
        .send({ visitedAt: '2025-12-24T18:30:00.000Z' })
        .expect(200);

      expect(res.body.visitedAt).toBe('2025-12-24T18:30:00.000Z');
    });

    it('answers 400 for a future date or a null date', async () => {
      const { body } = await addVisit(alice, aliceEntry, {}).expect(201);
      const patch = (b: object) =>
        api().patch(`/visits/${body.id}`).set('Authorization', alice).send(b);

      await patch({ visitedAt: '2999-01-01T00:00:00.000Z' }).expect(400);
      await patch({ visitedAt: null }).expect(400);
    });

    it('answers 404 for another user’s visit and leaves it unchanged', async () => {
      const { body } = await addVisit(bob, bobEntry, { rating: 4 }).expect(201);

      await api()
        .patch(`/visits/${body.id}`)
        .set('Authorization', alice)
        .send({ rating: 1 })
        .expect(404);
      const res = await api()
        .get(`/visits/${body.id}`)
        .set('Authorization', bob)
        .expect(200);
      expect(res.body.rating).toBe(4);
    });
  });
});
