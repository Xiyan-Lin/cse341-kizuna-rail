import { getDb } from '../db/connect.js';
import { getTripById as findTripById, getPaginatedTrips } from '../models/trips.js';

const allowedSortFields = ['id', 'name', 'distance', 'region', 'bestSeason'];
const positiveInteger = (value, fallback, max) => {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 1 && number <= max ? number : null;
};
export const parseTripQuery = (query) => {
    const errors = [];
    for (const key of Object.keys(query)) {
        if (!['page', 'limit', 'sort', 'order', 'q', 'region', 'season'].includes(key)) errors.push({ field: key, message: 'Unsupported query parameter.' });
    }
    const page = positiveInteger(query.page, 1, 100000);
    const limit = positiveInteger(query.limit, 10, 50);
    const sort = query.sort ?? 'name';
    const order = query.order ?? 'asc';
    if (page === null) errors.push({ field: 'page', message: 'page must be an integer from 1 to 100000.' });
    if (limit === null) errors.push({ field: 'limit', message: 'limit must be an integer from 1 to 50.' });
    if (!allowedSortFields.includes(sort)) errors.push({ field: 'sort', message: 'Unsupported sort field.' });
    if (!['asc', 'desc'].includes(order)) errors.push({ field: 'order', message: 'order must be asc or desc.' });
    const filter = {};
    const applied = { sort, order };
    if (query.q !== undefined) {
        if (typeof query.q !== 'string' || !query.q.trim() || query.q.trim().length > 100) {
            errors.push({ field: 'q', message: 'q must contain 1 to 100 characters.' });
        } else {
            applied.q = query.q.trim();
            filter.$text = { $search: applied.q };
        }
    }
    for (const [key, field, allowed] of [
        ['region', 'region', ['central', 'northern', 'kansai', 'hokkaido']],
        ['season', 'bestSeason', ['spring', 'summer', 'autumn', 'winter']]
    ]) {
        if (query[key] !== undefined) {
            if (!allowed.includes(query[key])) errors.push({ field: key, message: 'Unsupported ' + key + '.' });
            else {
                applied[key] = query[key];
                filter[field] = query[key];
            }
        }
    }
    return { errors, page, limit, sort, order, filter, applied };
};
export const getAllTrips = async (req, res) => {
    try {
        const { errors, page, limit, sort, order, filter, applied } = parseTripQuery(req.query);
        if (errors.length) return res.status(400).json({ errors });
        const { data, totalItems } = await getPaginatedTrips({ page, limit, sort, order: order === 'desc' ? -1 : 1, filter });
        return res.status(200).json({
            data,
            query: applied,
            pagination: {
                page, limit, totalItems,
                totalPages: Math.ceil(totalItems / limit),
                hasNextPage: page * limit < totalItems,
                hasPreviousPage: page > 1
            }
        });
    } catch (error) {
        console.error('Error fetching trips:', error.message);
        return res.status(500).json({ error: 'Failed to fetch trips' });
    }
};
export const getTripById = async (req, res) => {
    try {
        const trip = await findTripById(req.params.id);
        if (!trip) return res.status(404).json({ error: 'Trip not found' });
        return res.status(200).json(trip);
    } catch (error) {
        console.error('Error fetching trip:', error.message);
        return res.status(500).json({ error: 'Failed to fetch trip' });
    }
};
export const listTripsPage = (req, res) => {
    return res.render('trips/list', { title: 'Scenic Train Trips' });
};
export const tripDetailsPage = async (req, res, next) => {
    try {
        const { tripId } = req.params;
        const details = await findTripById(tripId);
        if (!details) {
            const error = new Error('Trip not found');
            error.status = 404;
            return next(error);
        }
        // Preserve schedules until Feature Set 2 replaces this legacy query.
        details.schedules = await getDb().collection('schedules').find({ tripId }).toArray();
        return res.render('trips/details', { title: 'Trip Details', details });
    } catch (error) {
        return next(error);
    }
};
