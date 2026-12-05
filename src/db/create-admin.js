import { connectToDb, closeDb } from './connect.js';
import { seedRoles } from './roles.js';
import { createUser, validateRegistration } from '../models/users.js';
const input = validateRegistration({
    displayName: process.env.ADMIN_DISPLAY_NAME || 'Demo Admin',
    username: process.env.ADMIN_USERNAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD
});
if (!input) throw new Error('Set valid ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD.');
try {
    await connectToDb();
    await seedRoles();
    await createUser(input, 'admin');
    console.log('Admin account created. No password was printed.');
} catch (error) {
    if (error.code === 11000) throw new Error('Username or email already exists. No account was promoted.');
    throw new Error('Admin creation failed. Verify database connection and input.');
} finally {
    await closeDb();
}
