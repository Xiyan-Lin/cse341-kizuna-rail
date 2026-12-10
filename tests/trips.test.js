import { describe, expect, test, vi } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import Trip from '../src/models/schemas/trips.js';
const firstId = 'alpine-panorama';
describe('W03 Trips feature', () => {
    test('lists seeded trips', async () => {
        const response = await request(app).get('/api/trips');
        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body.data).toHaveLength(6);
        expect(response.body.pagination).toEqual({ page: 1, limit: 10, totalItems: 6, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
        expect(response.body.data).toEqual(expect.arrayContaining([expect.objectContaining({ id: firstId })]));
    });
    test('pages contain different records and accurate metadata', async () => {
        const first = await request(app).get('/api/trips?page=1&limit=2');
        const second = await request(app).get('/api/trips?page=2&limit=2');
        expect(first.status).toBe(200);
        expect(second.status).toBe(200);
        expect(first.body.data).toHaveLength(2);
        expect(second.body.data).toHaveLength(2);
        expect(first.body.data.map(x => x.id).filter(id => second.body.data.some(x => x.id === id))).toEqual([]);
        expect(second.body.pagination).toEqual({ page: 2, limit: 2, totalItems: 6, totalPages: 3, hasNextPage: true, hasPreviousPage: true });
    });
    test('last page and out of range', async () => {
        const last = await request(app).get('/api/trips?page=2&limit=4');
        expect(last.body.data).toHaveLength(2);
        expect(last.body.pagination.hasNextPage).toBe(false);
        const beyond = await request(app).get('/api/trips?page=4&limit=4');
        expect(beyond.status).toBe(200);
        expect(beyond.body.data).toEqual([]);
    });
    test('rejects invalid pagination and sort values', async () => {
        for (const query of ['page=0','page=abc','page=1.5','page=100001','limit=0','limit=51','limit=2&limit=3','sort=password','order=no','unknown=1']) {
            const response = await request(app).get('/api/trips?' + query);
            expect(response.status).toBe(400);
            expect(response.body.errors[0].field).toBeTruthy();
        }
    });
    test('accepts maximum limit and sorts in either direction', async () => {
        const asc = await request(app).get('/api/trips?limit=50&sort=id&order=asc');
        const desc = await request(app).get('/api/trips?limit=50&sort=id&order=desc');
        expect(asc.status).toBe(200);
        expect(desc.body.data.map(x => x.id)).toEqual(asc.body.data.map(x => x.id).reverse());
    });
    test('empty collection returns successful empty results', async () => {
        await Trip.deleteMany({});
        const response = await request(app).get('/api/trips');
        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body.pagination.totalPages).toBe(0);
    });
    test('search matches names and descriptions', async () => {
        for (const term of ['Panorama', 'villages']) {
            const response = await request(app).get('/api/trips').query({ q: term });
            expect(response.status).toBe(200);
            expect(response.body.data.map(x => x.id)).toContain(firstId);
            expect(response.body.query.q).toBe(term);
        }
    });
    test('region and season exact filters work separately and together', async () => {
        for (const query of [{region:'central'}, {season:'autumn'}, {region:'central',season:'autumn'}]) {
            const response = await request(app).get('/api/trips').query(query);
            expect(response.status).toBe(200);
            expect(response.body.data.length).toBeGreaterThan(0);
            expect(response.body.data.every(x => (!query.region || x.region === query.region) && (!query.season || x.bestSeason === query.season))).toBe(true);
        }
    });
    test('combined search and filters count only matches', async () => {
        const response = await request(app).get('/api/trips').query({q:'Alps',region:'central',season:'autumn',limit:1});
        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(1);
        expect(response.body.pagination.totalItems).toBe(2);
        expect(response.body.pagination.totalPages).toBe(2);
        const second = await request(app).get('/api/trips').query({q:'Alps',region:'central',season:'autumn',limit:1,page:2});
        expect(second.status).toBe(200);
        expect(second.body.data).toHaveLength(1);
        expect(second.body.data[0].id).not.toBe(response.body.data[0].id);
    });
    test('no match returns 200 and zero count', async () => {
        const response = await request(app).get('/api/trips?q=zzzznomatch');
        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body.pagination.totalItems).toBe(0);
    });
    test('invalid search and filters return 400', async () => {
        for (const query of ['q=','q=%20','q=a&q=b','q='+ 'a'.repeat(101),'region=unknown','season=all','region=central&region=kansai']) {
            const response = await request(app).get('/api/trips?' + query);
            expect(response.status).toBe(400);
            expect(response.body.errors[0].field).toBeTruthy();
        }
    });
    test('returns one trip', async () => {
        const response = await request(app).get(`/api/trips/${firstId}`);
        expect(response.status).toBe(200);
        expect(response.body.id).toBe(firstId);
        expect(response.body).not.toHaveProperty('_id');
    });
    test('returns JSON 404', async () => {
        const response = await request(app).get('/api/trips/not-a-trip');
        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Trip not found' });
    });
    test('list database failure returns safe 500', async () => {
        const spy = vi.spyOn(Trip, 'find').mockImplementationOnce(() => { throw new Error('private database detail'); });
        try {
            const response = await request(app).get('/api/trips');
            expect(response.status).toBe(500);
            expect(response.body).toEqual({ error: 'Failed to fetch trips' });
        } finally { spy.mockRestore(); }
    });
    test('detail database failure returns safe 500', async () => {
        const spy = vi.spyOn(Trip, 'findOne').mockImplementationOnce(() => { throw new Error('private database detail'); });
        try {
            const response = await request(app).get(`/api/trips/${firstId}`);
            expect(response.status).toBe(500);
            expect(response.body).toEqual({ error: 'Failed to fetch trip' });
        } finally { spy.mockRestore(); }
    });
    test('list renders empty container and template', async () => {
        const response = await request(app).get('/trips');
        expect(response.status).toBe(200);
        expect(response.text).toContain('trip-card-template');
        expect(response.text).toContain('id="trips-list"');
        expect(response.text).not.toContain('Alpine Panorama Express');
    });
    test('details page renders model data', async () => {
        const response = await request(app).get(`/trips/${firstId}`);
        expect(response.status).toBe(200);
        expect(response.text).toContain('Alpine Panorama Express');
    });
    test('unknown detail returns 404', async () => {
        expect((await request(app).get('/trips/not-a-trip')).status).toBe(404);
    });
    test('schema rejects missing id and negative distance', () => {
        const error = new Trip({ distance: -1 }).validateSync();
        expect(error.errors).toHaveProperty('id');
        expect(error.errors).toHaveProperty('distance');
    });
    test('Swagger UI is served', async () => {
        const response = await request(app).get('/api-docs/');
        expect(response.status).toBe(200);
        expect(response.text).toContain('Swagger UI');
    });
});
