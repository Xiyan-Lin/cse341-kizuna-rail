import { timingSafeEqual } from 'node:crypto';
import Trip from '../models/schemas/trips.js';
import { getDb } from '../db/connect.js';

const strings = ['name', 'description', 'region', 'startStation', 'endStation', 'duration', 'bestSeason'];
const fields = [...strings, 'distance', 'highlights', 'operatingMonths', 'imageUrl'];
const publicTrip = (doc) => {
    const result = doc.toObject();
    delete result._id;
    return result;
};
const validId = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(id);
const validInput = (body, creating) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
    if (Object.keys(body).some(key => !fields.includes(key) && !(creating && key === 'id'))) return false;
    if (creating && !validId(body.id)) return false;
    if (strings.some(key => typeof body[key] !== 'string' || !body[key].trim())) return false;
    if (!['central', 'northern', 'kansai', 'hokkaido'].includes(body.region)) return false;
    if (!['spring', 'summer', 'autumn', 'winter'].includes(body.bestSeason)) return false;
    if (typeof body.distance !== 'number' || !Number.isFinite(body.distance) || body.distance < 0) return false;
    if (!Array.isArray(body.highlights) || body.highlights.some(x => typeof x !== 'string')) return false;
    if (!Array.isArray(body.operatingMonths) || body.operatingMonths.some(x => !Number.isInteger(x) || x < 1 || x > 12)) return false;
    return body.imageUrl === undefined || typeof body.imageUrl === 'string';
};
const stationsExist = async (body) => {
    const ids = [...new Set([body.startStation, body.endStation])];
    return await getDb().collection('stations').countDocuments({ id: { $in: ids } }) === ids.length;
};
export const requireTripCsrf = (req, res, next) => {
    const expected = req.session.csrfToken;
    const actual = req.get('X-CSRF-Token');
    if (typeof expected !== 'string' || typeof actual !== 'string' ||
        Buffer.byteLength(expected) !== Buffer.byteLength(actual) ||
        !timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) return res.status(403).json({ error: 'Invalid CSRF token' });
    return next();
};
const handleError = (res, error) => {
    if (error.code === 11000) return res.status(409).json({ error: 'Trip id already exists' });
    if (error.name === 'ValidationError') return res.status(400).json({ error: 'Invalid trip data' });
    console.error('Trip write failed:', error.message);
    return res.status(500).json({ error: 'Trip write failed' });
};
export const createTrip = async (req, res) => {
    try {
        if (!validInput(req.body, true) || !(await stationsExist(req.body))) return res.status(400).json({ error: 'Invalid trip data' });
        const trip = await Trip.create(req.body);
        return res.status(201).location('/api/trips/' + trip.id).json(publicTrip(trip));
    } catch (error) { return handleError(res, error); }
};
export const updateTrip = async (req, res) => {
    try {
        if (!validId(req.params.id) || !validInput(req.body, false) || !(await stationsExist(req.body))) return res.status(400).json({ error: 'Invalid trip data' });
        const changes = { $set: req.body };
        if (req.body.imageUrl === undefined) changes.$unset = { imageUrl: 1 };
        const trip = await Trip.findOneAndUpdate({ id: req.params.id }, changes, { new: true, runValidators: true });
        if (!trip) return res.status(404).json({ error: 'Trip not found' });
        return res.status(200).json(publicTrip(trip));
    } catch (error) { return handleError(res, error); }
};
export const deleteTrip = async (req, res) => {
    try {
        if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid trip id' });
        if (await getDb().collection('schedules').findOne({ tripId: req.params.id })) return res.status(409).json({ error: 'Trip has schedules' });
        const result = await Trip.deleteOne({ id: req.params.id });
        if (!result.deletedCount) return res.status(404).json({ error: 'Trip not found' });
        return res.status(204).end();
    } catch (error) { return handleError(res, error); }
};
