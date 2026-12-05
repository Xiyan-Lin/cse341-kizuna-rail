import bcrypt from 'bcrypt';
import Role from './schemas/roles.js';
import User from './schemas/users.js';
export const normalize = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';
export const validateRegistration = (input) => {
    const displayName = typeof input.displayName === 'string' ? input.displayName.trim() : '';
    const username = normalize(input.username);
    const email = normalize(input.email);
    const password = input.password;
    if (!displayName || displayName.length > 100 || !/^[a-z0-9_.-]{3,40}$/.test(username) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return null;
    return { displayName, username, email, password };
};
export const createUser = async (input, roleName = 'customer') => {
    const role = await Role.findOne({ name: roleName });
    if (!role) throw new Error('Standard roles have not been seeded.');
    const passwordHash = await bcrypt.hash(input.password, 12);
    return User.create({ displayName: input.displayName, username: input.username, email: input.email, passwordHash, role: role._id });
};
export const findUserByEmail = async (email) => User.findOne({ email: normalize(email) }).select('+passwordHash').populate('role');
export const verifyPassword = async (password, hash) => bcrypt.compare(password, hash);
export const safeUser = (user) => ({
    id: user._id.toString(), displayName: user.displayName, name: user.displayName,
    username: user.username, email: user.email, role: user.role.name
});
