import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchTrips } from '../public/js/trips-catalog.js';
const payload = { data: [{ id: 'a' }], pagination: { page: 1, limit: 10, totalItems: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false } };
test('default request uses page one and limit ten', async () => {
    const actual = await fetchTrips({}, async url => {
        assert.equal(url, '/api/trips?page=1&limit=10');
        return { ok: true, json: async () => payload };
    });
    assert.deepEqual(actual, payload);
});
test('requested page is sent to the API', async () => {
    await fetchTrips({ page: 2, limit: 10 }, async url => {
        assert.equal(url, '/api/trips?page=2&limit=10');
        return { ok: true, json: async () => payload };
    });
});
test('empty results are valid', async () => {
    const empty = { ...payload, data: [], pagination: { ...payload.pagination, totalItems: 0, totalPages: 0 } };
    assert.deepEqual(await fetchTrips({}, async () => ({ ok: true, json: async () => empty })), empty);
});
test('HTTP error is rejected', async () => {
    await assert.rejects(fetchTrips({}, async () => ({ ok: false, status: 500 })), /500/);
});
test('invalid payload is rejected', async () => {
    await assert.rejects(fetchTrips({}, async () => ({ ok: true, json: async () => ({ data: [] }) })), /Invalid trips response/);
});
test('search and filters are encoded and kept when paging', async () => {
    await fetchTrips({ page: 2, q: 'Alpine Express', region: 'central', season: 'autumn' }, async url => {
        const params = new URL(url, 'http://localhost').searchParams;
        assert.equal(params.get('page'), '2');
        assert.equal(params.get('q'), 'Alpine Express');
        assert.equal(params.get('region'), 'central');
        assert.equal(params.get('season'), 'autumn');
        return { ok: true, json: async () => payload };
    });
});
test('all filters and blank keyword are omitted', async () => {
    await fetchTrips({ q: '', region: 'all', season: 'all' }, async url => {
        assert.equal(url, '/api/trips?page=1&limit=10');
        return { ok: true, json: async () => payload };
    });
});

test('literal all keyword is sent but all filter options are omitted', async () => {
    await fetchTrips({ q: 'all', region: 'all', season: 'all' }, async url => {
        assert.equal(url, '/api/trips?page=1&limit=10&q=all');
        return { ok: true, json: async () => payload };
    });
});
