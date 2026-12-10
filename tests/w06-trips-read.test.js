import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Trip from '../src/models/schemas/trips.js';

describe('W06 Trips read API', () => {
    test('lists six seeded trips with public fields and metadata', async () => {
        const response = await request(app).get('/api/trips');
        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body.data).toHaveLength(6);
        expect(response.body.data).toEqual(expect.arrayContaining([
            expect.objectContaining({ id: 'alpine-panorama', name: 'Alpine Panorama Express', region: 'central', distance: 180 })
        ]));
        expect(response.body.data.every(trip => !('_id' in trip))).toBe(true);
        expect(response.body.pagination).toEqual({ page: 1, limit: 10, totalItems: 6, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
    });
    test('returns known trip stations and description', async () => {
        const seed = await Trip.findOne({ id: 'alpine-panorama' }).lean();
        expect(seed).not.toBeNull();
        const response = await request(app).get('/api/trips/' + seed.id);
        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ id: seed.id, name: 'Alpine Panorama Express', startStation: 'nagoya', endStation: 'toyama', distance: 180 });
        expect(response.body.description).toContain('Japanese Alps');
        expect(response.body).not.toHaveProperty('_id');
    });
    test('returns safe JSON 404 for unknown trip id', async () => {
        const response = await request(app).get('/api/trips/w06-missing-trip');
        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body).toEqual({ error: 'Trip not found' });
    });
    test('removing a fixture makes it unavailable', async () => {
        await Trip.deleteOne({ id: 'alpine-panorama' });
        expect((await request(app).get('/api/trips/alpine-panorama')).status).toBe(404);
    });
    test('starts with original fixture independently', async () => {
        expect((await request(app).get('/api/trips/alpine-panorama')).status).toBe(200);
        expect(await Trip.countDocuments({})).toBe(6);
    });
});
