import { createServerApp } from './app.js';
import mongoose from 'mongoose';
import { connectToDb, closeDb } from './src/db/connect.js';

const NODE_ENV = process.env.NODE_ENV?.toLowerCase() || 'production';
const PORT = Number(process.env.PORT || 3000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65534) throw new Error('PORT must be an integer from 1 to 65534.');

const db = await connectToDb();
const app = createServerApp(mongoose.connection.getClient(), db.databaseName);

// Only report success and start live reload after HTTP has bound successfully.
const server = app.listen(PORT);
server.once('error', async (error) => {
    console.error('HTTP server failed:', error.code || error.name, error.message);
    try {
        await closeDb();
    } finally {
        process.exit(1);
    }
});
server.once('listening', async () => {
    console.log(`Server is running on http://127.0.0.1:${PORT}`);
    if (!NODE_ENV.includes('dev')) return;
    try {
        const ws = await import('ws');
        const wsPort = PORT + 1;
        const wsServer = new ws.WebSocketServer({ port: wsPort });
        wsServer.on('listening', () => console.log(`WebSocket server is running on port ${wsPort}`));
        wsServer.on('error', (error) => {
            console.warn('Live reload unavailable:', error.code || error.name, error.message);
        });
    } catch (error) {
        console.warn('Live reload unavailable:', error.message);
    }
});
