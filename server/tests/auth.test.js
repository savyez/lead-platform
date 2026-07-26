import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';

// Setup environment variables for test execution
process.env.ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'test_secret_key_12345';
process.env.REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'test_refresh_secret_key_12345';

// Helper to sign mock JWT tokens for testing
function generateTestToken(user = { id: 1, email: 'member@example.com', role: 'member' }) {
    return jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });
}

describe('RBAC & Auth Integration Tests', () => {

    describe('401 Unauthorized Protection (Unauthenticated Requests)', () => {
        test('GET /api/auth/me without token should return 401 Unauthorized', async () => {
            const res = await request(app).get('/api/auth/me');
            expect(res.statusCode).toEqual(401);
            expect(res.body.status).toEqual('error');
            expect(res.body.message).toMatch(/token is required/i);
        });

        test('GET /api/leads without token should return 401 Unauthorized', async () => {
            const res = await request(app).get('/api/leads');
            expect(res.statusCode).toEqual(401);
            expect(res.body.status).toEqual('error');
        });

        test('GET /api/leads/1 without token should return 401 Unauthorized', async () => {
            const res = await request(app).get('/api/leads/1');
            expect(res.statusCode).toEqual(401);
        });

        test('POST /api/leads without token should return 401 Unauthorized', async () => {
            const res = await request(app)
                .post('/api/leads')
                .send({ name: 'Test Lead', contact_info: 'test@example.com' });
            expect(res.statusCode).toEqual(401);
        });

        test('PATCH /api/leads/1 without token should return 401 Unauthorized', async () => {
            const res = await request(app)
                .patch('/api/leads/1')
                .send({ status: 'contacted' });
            expect(res.statusCode).toEqual(401);
        });

        test('GET /api/users without token should return 401 Unauthorized', async () => {
            const res = await request(app).get('/api/users');
            expect(res.statusCode).toEqual(401);
        });

        test('PATCH /api/users/1/role without token should return 401 Unauthorized', async () => {
            const res = await request(app)
                .patch('/api/users/1/role')
                .send({ role: 'admin' });
            expect(res.statusCode).toEqual(401);
        });

        test('Request with an invalid / malformed token should return 401 Unauthorized', async () => {
            const res = await request(app)
                .get('/api/leads')
                .set('Authorization', 'Bearer invalid_token_xyz');
            expect(res.statusCode).toEqual(401);
            expect(res.body.message).toMatch(/invalid or expired/i);
        });
    });

    describe('403 Forbidden Protection (Role Enforcement for Members on Admin Routes)', () => {
        const memberToken = generateTestToken({ id: 2, email: 'member@company.com', role: 'member' });

        test('Member user accessing GET /api/users should return 403 Forbidden', async () => {
            const res = await request(app)
                .get('/api/users')
                .set('Authorization', `Bearer ${memberToken}`);
            
            expect(res.statusCode).toEqual(403);
            expect(res.body.status).toEqual('error');
            expect(res.body.message).toMatch(/access denied|permission/i);
        });

        test('Member user accessing PATCH /api/users/1/role should return 403 Forbidden', async () => {
            const res = await request(app)
                .patch('/api/users/1/role')
                .set('Authorization', `Bearer ${memberToken}`)
                .send({ role: 'admin' });

            expect(res.statusCode).toEqual(403);
            expect(res.body.status).toEqual('error');
        });

        test('Member user accessing DELETE /api/leads/1 should return 403 Forbidden', async () => {
            const res = await request(app)
                .delete('/api/leads/1')
                .set('Authorization', `Bearer ${memberToken}`);

            expect(res.statusCode).toEqual(403);
            expect(res.body.status).toEqual('error');
        });
    });

    describe('Public Routes Accessibility', () => {
        test('POST /api/leads/capture without token should be allowed (400 if body is missing, not 401)', async () => {
            const res = await request(app)
                .post('/api/leads/capture')
                .send({});
            
            // Should return 400 Bad Request due to missing fields, proving route is public (not 401)
            expect(res.statusCode).toEqual(400);
            expect(res.body.message).toMatch(/lead name is required/i);
        });

        test('POST /api/auth/register without token should be allowed (400 if body is missing, not 401)', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .send({});
            
            expect(res.statusCode).toEqual(400);
            expect(res.body.message).toMatch(/name, email or password/i);
        });
    });

});
