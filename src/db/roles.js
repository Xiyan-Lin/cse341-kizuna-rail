import Role from '../models/schemas/roles.js';
import User from '../models/schemas/users.js';
export const seedRoles = async () => {
    await Role.createIndexes();
    for (const name of ['customer', 'admin']) {
        await Role.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
    }
    await User.createIndexes();
};
