import { connectToDb, closeDb } from './connect.js';
import Trip from '../models/schemas/trips.js';
try {
    await connectToDb();
    await Trip.createIndexes();
    console.log('Trip indexes ready.');
} finally {
    await closeDb();
}
