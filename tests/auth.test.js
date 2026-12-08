import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import User from '../src/models/schemas/users.js';
import Role from '../src/models/schemas/roles.js';
import { createUser } from '../src/models/users.js';

const customer = { displayName: 'Demo Customer', username: 'demo_customer', email: 'customer@example.test', password: 'test-password-123' };
const admin = { displayName: 'Demo Admin', username: 'demo_admin', email: 'admin@example.test', password: 'test-password-456' };
const token = (response) => response.text.match(/name="_csrf" value="([^"]+)"/)[1];
const register = async (agent, input = customer) => {
    const page = await agent.get('/register');
    return agent.post('/register').type('form').send({ ...input, _csrf: token(page) });
};
const login = async (agent, input = customer) => {
    const page = await agent.get('/login');
    return agent.post('/login').type('form').send({ email: input.email, password: input.password, _csrf: token(page) });
};

describe('W04 Core Authentication', () => {
    test('guest home and error pages render without a session', async () => {
        const home = await request(app).get('/');
        expect(home.status).toBe(200);
        expect(home.text).toContain('href="/login"');
        expect((await request(app).get('/not-a-real-page')).status).toBe(404);
        expect((await request(app).get('/500')).status).toBe(500);
    });
    test('seeds both roles', async () => expect((await Role.find({})).map((role) => role.name).sort()).toEqual(['admin','customer']));
    test('registration hashes password and ignores supplied admin role', async () => {
        const agent = request.agent(app);
        expect((await register(agent, { ...customer, role: 'admin' })).status).toBe(303);
        const stored = await User.findOne({ email: customer.email }).select('+passwordHash').populate('role');
        expect(stored.passwordHash).not.toBe(customer.password);
        expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
        expect(stored.role.name).toBe('customer');
        expect((await User.findOne({ email: customer.email })).passwordHash).toBeUndefined();
    });
    test('duplicate registration is rejected', async () => {
        const agent = request.agent(app);
        await register(agent);
        expect((await register(agent)).status).toBe(409);
    });
    test('invalid registration is rejected', async () => {
        expect((await register(request.agent(app), { ...customer, password: 'short' })).status).toBe(400);
    });
    test('guest pages redirect and protected APIs return 401', async () => {
        expect((await request(app).get('/account')).headers.location).toBe('/login');
        expect((await request(app).get('/admin')).headers.location).toBe('/login');
        expect((await request(app).get('/api/account')).status).toBe(401);
        expect((await request(app).get('/api/admin/status')).status).toBe(401);
    });
    test('customer session works and admin access is forbidden', async () => {
        const agent = request.agent(app);
        await register(agent);
        const response = await login(agent);
        expect(response.status).toBe(303);
        expect(response.headers.location).toBe('/account');
        expect((await agent.get('/account')).text).toContain(customer.displayName);
        const account = await agent.get('/api/account');
        expect(account.status).toBe(200);
        expect(account.body.user.role).toBe('customer');
        expect(account.body.user).not.toHaveProperty('passwordHash');
        expect((await agent.get('/admin')).status).toBe(403);
        expect((await agent.get('/api/admin/status')).status).toBe(403);
    });
    test('admin session grants admin access', async () => {
        await createUser(admin, 'admin');
        const agent = request.agent(app);
        expect((await login(agent, admin)).headers.location).toBe('/admin');
        expect((await agent.get('/admin')).text).toContain('Welcome to the Admin Dashboard');
        expect((await agent.get('/api/admin/status')).status).toBe(200);
    });
    test('incorrect password returns 401', async () => {
        const agent = request.agent(app);
        await register(agent);
        expect((await login(agent, { ...customer, password: 'incorrect-password' })).status).toBe(401);
        expect((await agent.get('/api/account')).status).toBe(401);
    });
    test('logout destroys session', async () => {
        const agent = request.agent(app);
        await register(agent);
        await login(agent);
        const page = await agent.get('/account');
        expect((await agent.post('/logout').type('form').send({ _csrf: token(page) })).status).toBe(303);
        expect((await agent.get('/api/account')).status).toBe(401);
    });
    test('missing CSRF token is rejected', async () => {
        expect((await request(app).post('/register').type('form').send(customer)).status).toBe(403);
    });
    test('role changes apply to an existing session', async () => {
        await createUser(admin, 'admin');
        const agent = request.agent(app);
        await login(agent, admin);
        const role = await Role.findOne({ name: 'customer' });
        await User.updateOne({ email: admin.email }, { role: role._id });
        expect((await agent.get('/api/admin/status')).status).toBe(403);
    });
});
