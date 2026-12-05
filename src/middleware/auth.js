import { randomBytes, timingSafeEqual } from 'node:crypto';
import User from '../models/schemas/users.js';
import { safeUser } from '../models/users.js';
export const loadSessionUser = async (req, res, next) => {
    res.locals.user = null;
    res.locals.csrfToken = '';
    try {
        req.user = null;
        if (req.session.user?.id) {
            const user = await User.findById(req.session.user.id).populate('role');
            if (user?.role) {
                req.user = safeUser(user);
                if (JSON.stringify(req.session.user) !== JSON.stringify(req.user)) req.session.user = req.user;
            } else delete req.session.user;
        }
        res.locals.user = req.user;
        res.locals.csrfToken = req.session.csrfToken || '';
        return next();
    } catch (error) {
        return next(error);
    }
};
export const issueCsrf = (req, res) => {
    if (!req.session.csrfToken) req.session.csrfToken = randomBytes(32).toString('hex');
    res.locals.csrfToken = req.session.csrfToken;
};
export const requireCsrf = (req, res, next) => {
    const expected = req.session.csrfToken;
    const actual = req.body?._csrf;
    if (typeof expected !== 'string' || typeof actual !== 'string' ||
        Buffer.byteLength(actual) !== Buffer.byteLength(expected) ||
        !timingSafeEqual(Buffer.from(actual), Buffer.from(expected))) {
        return res.status(403).render('errors/403', { title: 'Forbidden' });
    }
    return next();
};
export const requireApiLogin = (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    return next();
};
export const requirePageLogin = (req, res, next) => {
    if (!req.user) return res.redirect('/login');
    return next();
};
export const requireApiRole = (role) => (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role !== role) return res.status(403).json({ error: 'Forbidden' });
    return next();
};
export const requirePageRole = (role) => (req, res, next) => {
    if (!req.user) return res.redirect('/login');
    if (req.user.role !== role) return res.status(403).render('errors/403', { title: 'Forbidden' });
    return next();
};
