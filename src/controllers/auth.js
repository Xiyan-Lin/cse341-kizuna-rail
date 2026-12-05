import { createUser, findUserByEmail, verifyPassword, safeUser, validateRegistration } from '../models/users.js';
import { issueCsrf } from '../middleware/auth.js';
const renderForm = (req, res, view, status = 200, error = '') => {
    issueCsrf(req, res);
    return res.status(status).render(view, { title: view === 'register' ? 'Register' : 'Login', error });
};
export const registerPage = (req, res) => renderForm(req, res, 'register');
export const loginPage = (req, res) => renderForm(req, res, 'login');
export const register = async (req, res, next) => {
    const input = validateRegistration(req.body || {});
    if (!input) return renderForm(req, res, 'register', 400, 'Enter valid details and a password of at least 8 characters (up to 72 UTF-8 bytes).');
    try {
        await createUser(input, 'customer');
        return res.redirect(303, '/login');
    } catch (error) {
        if (error.code === 11000) return renderForm(req, res, 'register', 409, 'Username or email is already in use.');
        return next(error);
    }
};
export const login = async (req, res, next) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72) {
        return renderForm(req, res, 'login', 400, 'Enter a valid email and password.');
    }
    try {
        const user = await findUserByEmail(email);
        if (!user?.role || !(await verifyPassword(password, user.passwordHash))) {
            return renderForm(req, res, 'login', 401, 'Invalid email or password.');
        }
        await new Promise((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
        req.session.user = safeUser(user);
        issueCsrf(req, res);
        await new Promise((resolve, reject) => req.session.save((error) => error ? reject(error) : resolve()));
        return res.redirect(303, user.role.name === 'admin' ? '/admin' : '/account');
    } catch (error) {
        return next(error);
    }
};
export const logout = async (req, res, next) => {
    try {
        await new Promise((resolve, reject) => req.session.destroy((error) => error ? reject(error) : resolve()));
        res.clearCookie('kizuna.sid', { path: '/' });
        return res.redirect(303, '/login');
    } catch (error) {
        return next(error);
    }
};
export const accountPage = (req, res) => {
    issueCsrf(req, res);
    return res.render('account', { title: 'My Account' });
};
export const adminPage = (req, res) => {
    issueCsrf(req, res);
    return res.render('admin', { title: 'Admin Dashboard' });
};
export const accountApi = (req, res) => res.status(200).json({ user: req.user });
export const adminStatusApi = (req, res) => res.status(200).json({ message: 'Admin access granted' });
