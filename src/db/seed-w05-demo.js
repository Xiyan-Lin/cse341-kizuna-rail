import { connectToDb, closeDb } from './connect.js';
import trips from './seeds/trips.json' with { type: 'json' };
if (process.env.MONGODB_DB_NAME !== 'kizuna-rail-w05-makeup') throw new Error('Demo data requires MONGODB_DB_NAME=kizuna-rail-w05-makeup.');
try {
    const db = await connectToDb();
    const collection = db.collection('trips');
    for (let i = 1; i <= 18; i++) {
        const original = trips[(i - 1) % trips.length];
        const id = 'w05-demo-' + String(i).padStart(2, '0');
        await collection.updateOne({ id }, { $setOnInsert: { ...original, id, name: original.name + ' (Demo ' + i + ')' } }, { upsert: true });
    }
    console.log('W05 demo trips ready. Total trips:', await collection.countDocuments({}));
} finally {
    await closeDb();
}
