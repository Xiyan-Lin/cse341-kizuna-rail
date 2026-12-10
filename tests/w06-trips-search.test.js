import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Trip from '../src/models/schemas/trips.js';

const get = query => request(app).get('/api/trips').query(query);
const ids = response => response.body.data.map(trip => trip.id);
const meta = (page, limit, totalItems) => ({
    page, limit, totalItems, totalPages: Math.ceil(totalItems / limit),
    hasNextPage: page * limit < totalItems, hasPreviousPage: page > 1
});

describe('W06 Trips pagination and search API', () => {
    test('first and last page return exact ids and complete metadata', async () => {
        const first = await get({ page: 1, limit: 4, sort: 'id' });
        const last = await get({ page: 2, limit: 4, sort: 'id' });
        expect(first.status).toBe(200);
        expect(last.status).toBe(200);
        expect(ids(first)).toEqual(['alpine-panorama', 'coastal-breeze', 'gorge-explorer', 'romantic-gorge']);
        expect(ids(last)).toEqual(['sakura-valley', 'winter-wetlands']);
        expect(first.body.pagination).toEqual(meta(1, 4, 6));
        expect(last.body.pagination).toEqual(meta(2, 4, 6));
    });
    test('region filter returns exact central trips', async () => {
        const response = await get({ region: 'central', sort: 'id' });
        expect(response.status).toBe(200);
        expect(ids(response)).toEqual(['alpine-panorama', 'gorge-explorer']);
        expect(response.body.data.every(trip => trip.region === 'central')).toBe(true);
        expect(response.body.pagination).toEqual(meta(1, 10, 2));
        expect(response.body.query.region).toBe('central');
    });
    test('season filter returns exact autumn trips', async () => {
        const response = await get({ season: 'autumn', sort: 'id' });
        expect(response.status).toBe(200);
        expect(ids(response)).toEqual(['alpine-panorama', 'gorge-explorer', 'romantic-gorge']);
        expect(response.body.data.every(trip => trip.bestSeason === 'autumn')).toBe(true);
        expect(response.body.pagination).toEqual(meta(1, 10, 3));
    });
    test('keyword matches name and description', async () => {
        const name = await get({ q: 'Panorama' });
        const description = await get({ q: 'Alps', sort: 'id' });
        expect(name.status).toBe(200);
        expect(ids(name)).toEqual(['alpine-panorama']);
        expect(description.status).toBe(200);
        expect(ids(description)).toEqual(['alpine-panorama', 'gorge-explorer']);
        expect(description.body.pagination).toEqual(meta(1, 10, 2));
    });
    test('combined search paginates only matching records', async () => {
        const query = { q: 'Alps', region: 'central', season: 'autumn', sort: 'id', limit: 1 };
        const first = await get({ ...query, page: 1 });
        const second = await get({ ...query, page: 2 });
        expect(first.status).toBe(200);
        expect(second.status).toBe(200);
        expect(ids(first)).toEqual(['alpine-panorama']);
        expect(ids(second)).toEqual(['gorge-explorer']);
        expect(first.body.pagination).toEqual(meta(1, 1, 2));
        expect(second.body.pagination).toEqual(meta(2, 1, 2));
        expect(second.body.query).toEqual({ sort: 'id', order: 'asc', q: 'Alps', region: 'central', season: 'autumn' });
    });
    test('no matches return 200 empty array and zero metadata', async () => {
        const response = await get({ q: 'zzzznomatch' });
        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body.pagination).toEqual(meta(1, 10, 0));
    });
    test('equal primary sort values use stable public id tie breaker', async () => {
        await Trip.updateMany({ region: 'central' }, { $set: { distance: 100 } });
        const query = { region: 'central', sort: 'distance', order: 'asc', limit: 1 };
        const first = await get({ ...query, page: 1 });
        const second = await get({ ...query, page: 2 });
        expect(first.status).toBe(200);
        expect(second.status).toBe(200);
        expect(ids(first)).toEqual(['alpine-panorama']);
        expect(ids(second)).toEqual(['gorge-explorer']);
        expect(first.body.data[0].distance).toBe(second.body.data[0].distance);
    });
    test('invalid query parameters report the rejected field', async () => {
        for (const [query, field] of [[{ limit: 51 }, 'limit'], [{ page: 0 }, 'page'], [{ region: 'unknown' }, 'region'], [{ season: 'all' }, 'season'], [{ q: ' ' }, 'q'], [{ sort: 'password' }, 'sort']]) {
            const response = await get(query);
            expect(response.status).toBe(400);
            expect(response.body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
        }
    });
});
