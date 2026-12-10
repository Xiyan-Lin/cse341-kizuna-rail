import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Trip from '../src/models/schemas/trips.js';
import { createUser } from '../src/models/users.js';

const fixture = (overrides = {}) => ({
    id: 'w06-test-trip', name: 'Test Alpine Trip', description: 'Temporary test trip',
    region: 'central', startStation: 'nagoya', endStation: 'toyama', duration: '2 hours',
    distance: 80, highlights: ['Mountain view'], bestSeason: 'autumn', operatingMonths: [9, 10], ...overrides
});
const replacement = () => {
    const data = fixture({ name: 'Updated Test Trip', distance: 90 });
    delete data.id;
    return data;
};
const token = page => page.text.match(/name="_csrf" value="([^"]+)"/)[1];
const signIn = async (role = 'admin') => {
    const input = { displayName: 'W06 Test User', username: 'w06_' + role, email: role + '@example.test', password: 'test-password-123' };
    await createUser(input, role);
    const agent = request.agent(app);
    const page = await agent.get('/login');
    const login = await agent.post('/login').type('form').send({ email: input.email, password: input.password, _csrf: token(page) });
    expect(login.status).toBe(303);
    const account = await agent.get(role === 'admin' ? '/admin' : '/account');
    expect(account.status).toBe(200);
    return { agent, csrf: token(account) };
};

describe('W06 Trips write API', () => {
    test('admin creates trip and database stores the new fields', async () => {
        const { agent, csrf } = await signIn();
        const response = await agent.post('/api/trips').set('X-CSRF-Token', csrf).send(fixture());
        expect(response.status).toBe(201);
        expect(response.headers.location).toBe('/api/trips/w06-test-trip');
        expect(response.body).toMatchObject(fixture());
        expect(response.body).not.toHaveProperty('_id');
        expect(await Trip.findOne({ id: fixture().id }).lean()).toMatchObject(fixture());
    });
    test('admin updates a trip and database stores changed fields', async () => {
        await Trip.create(fixture());
        const { agent, csrf } = await signIn();
        const response = await agent.put('/api/trips/w06-test-trip').set('X-CSRF-Token', csrf).send(replacement());
        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ id: fixture().id, ...replacement() });
        expect(await Trip.findOne({ id: fixture().id }).lean()).toMatchObject(replacement());
    });
    test('admin deletes an unreferenced trip and database no longer contains it', async () => {
        await Trip.create(fixture());
        const { agent, csrf } = await signIn();
        const response = await agent.delete('/api/trips/w06-test-trip').set('X-CSRF-Token', csrf);
        expect(response.status).toBe(204);
        expect(response.text).toBe('');
        expect(await Trip.findOne({ id: fixture().id })).toBeNull();
    });
    test('guest cannot create update or delete trips', async () => {
        const agent = request(app);
        expect((await agent.post('/api/trips').send(fixture())).status).toBe(401);
        expect((await agent.put('/api/trips/alpine-panorama').send(replacement())).status).toBe(401);
        expect((await agent.delete('/api/trips/alpine-panorama')).status).toBe(401);
        expect(await Trip.countDocuments({})).toBe(6);
        expect((await Trip.findOne({ id: 'alpine-panorama' })).distance).toBe(180);
    });
    test('customer cannot create update or delete trips', async () => {
        const { agent, csrf } = await signIn('customer');
        expect((await agent.post('/api/trips').set('X-CSRF-Token', csrf).send(fixture())).status).toBe(403);
        expect((await agent.put('/api/trips/alpine-panorama').set('X-CSRF-Token', csrf).send(replacement())).status).toBe(403);
        expect((await agent.delete('/api/trips/alpine-panorama').set('X-CSRF-Token', csrf)).status).toBe(403);
        expect(await Trip.countDocuments({})).toBe(6);
        expect((await Trip.findOne({ id: 'alpine-panorama' })).distance).toBe(180);
    });
    test('admin without valid CSRF token cannot write', async () => {
        const { agent } = await signIn();
        expect((await agent.post('/api/trips').send(fixture())).status).toBe(403);
        expect((await agent.post('/api/trips').set('X-CSRF-Token', 'wrong').send(fixture())).body).toEqual({ error: 'Invalid CSRF token' });
        expect(await Trip.countDocuments({})).toBe(6);
    });
    test('invalid data and unknown stations return 400 without saving', async () => {
        const { agent, csrf } = await signIn();
        for (const data of [fixture({ distance: -1 }), fixture({ startStation: 'unknown-station' }), fixture({ extra: true })]) {
            const response = await agent.post('/api/trips').set('X-CSRF-Token', csrf).send(data);
            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: 'Invalid trip data' });
        }
        expect(await Trip.findOne({ id: fixture().id })).toBeNull();
    });
    test('duplicate public id returns 409', async () => {
        const { agent, csrf } = await signIn();
        const response = await agent.post('/api/trips').set('X-CSRF-Token', csrf).send(fixture({ id: 'alpine-panorama' }));
        expect(response.status).toBe(409);
        expect(response.body).toEqual({ error: 'Trip id already exists' });
        expect(await Trip.countDocuments({ id: 'alpine-panorama' })).toBe(1);
    });
    test('missing update and delete return 404', async () => {
        const { agent, csrf } = await signIn();
        const update = await agent.put('/api/trips/w06-missing-trip').set('X-CSRF-Token', csrf).send(replacement());
        const deletion = await agent.delete('/api/trips/w06-missing-trip').set('X-CSRF-Token', csrf);
        expect(update.status).toBe(404);
        expect(deletion.status).toBe(404);
        expect(update.body).toEqual({ error: 'Trip not found' });
        expect(deletion.body).toEqual({ error: 'Trip not found' });
    });
    test('cannot delete a trip referenced by schedules', async () => {
        const { agent, csrf } = await signIn();
        const response = await agent.delete('/api/trips/alpine-panorama').set('X-CSRF-Token', csrf);
        expect(response.status).toBe(409);
        expect(response.body).toEqual({ error: 'Trip has schedules' });
        expect(await Trip.findOne({ id: 'alpine-panorama' })).not.toBeNull();
    });
    test('cannot change public id during update', async () => {
        await Trip.create(fixture());
        const { agent, csrf } = await signIn();
        const response = await agent.put('/api/trips/w06-test-trip').set('X-CSRF-Token', csrf).send(fixture({ id: 'new-id' }));
        expect(response.status).toBe(400);
        expect(await Trip.findOne({ id: 'w06-test-trip' })).not.toBeNull();
        expect(await Trip.findOne({ id: 'new-id' })).toBeNull();
    });
});
