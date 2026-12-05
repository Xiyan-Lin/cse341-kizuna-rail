import { connectToDb, closeDb } from './connect.js';
import { seedRoles } from './roles.js';
try {
    await connectToDb();
    await seedRoles();
    console.log('Standard roles ready: customer, admin.');
} finally {
    await closeDb();
}
