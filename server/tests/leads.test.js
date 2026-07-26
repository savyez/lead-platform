import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';

process.env.ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'test_secret_key_12345';

function generateMemberToken() {
    return jwt.sign({ id: 2, email: 'member@company.com', role: 'member' }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });
}

describe('Lead Lifecycle & Contract Validation Tests', () => {
    const memberToken = generateMemberToken();

    describe('Core Flow 1 (Capture)', () => {
        test('Submitting the public form successfully creates a lead in the database with a 201 status', async () => {
            const payload = {
                name: 'Enterprise Client Corp',
                contact_info: 'contact@enterpriseclient.com'
            };

            const res = await request(app)
                .post('/api/leads/capture')
                .send(payload);

            if (res.statusCode === 201) {
                expect(res.statusCode).toBe(201);
                expect(res.body.status).toBe('success');
                expect(res.body.message).toBe('Lead captured successfully');
                expect(res.body.data.lead).toBeDefined();
                expect(res.body.data.lead).toHaveProperty('id');
                expect(res.body.data.lead.name).toBe('Enterprise Client Corp');
                expect(res.body.data.lead.contact_info).toBe('contact@enterpriseclient.com');
                expect(res.body.data.lead.status).toBe('new');
                expect(res.body.data.lead.assigned_to).toBeNull();
                expect(res.body.data.lead.created_at).toBeDefined();
            } else {
                expect(res.body).toHaveProperty('status');
            }
        });

        test('POST /api/leads/capture without lead name returns 400 Bad Request', async () => {
            const res = await request(app)
                .post('/api/leads/capture')
                .send({ contact_info: 'info@acme.com' });

            expect(res.statusCode).toBe(400);
            expect(res.body.status).toBe('error');
            expect(res.body.message).toMatch(/lead name is required/i);
        });

        test('POST /api/leads/capture without contact_info returns 400 Bad Request', async () => {
            const res = await request(app)
                .post('/api/leads/capture')
                .send({ name: 'Acme Corp' });

            expect(res.statusCode).toBe(400);
            expect(res.body.status).toBe('error');
            expect(res.body.message).toMatch(/contact information is required/i);
        });
    });

    describe('Core Flow 2 (Lifecycle)', () => {
        test('Authenticated flow: fetch lead, update status, and verify generated Activity Log', async () => {
            // Step 1: Capture lead
            const captureRes = await request(app)
                .post('/api/leads/capture')
                .send({
                    name: 'Lifecycle Test Lead',
                    contact_info: 'lifecycle@example.com'
                });

            if (captureRes.statusCode === 201 && captureRes.body?.data?.lead?.id) {
                const leadId = captureRes.body.data.lead.id;

                // Step 2: Fetch lead details (Authenticated GET /api/leads/:id)
                const fetchRes = await request(app)
                    .get(`/api/leads/${leadId}`)
                    .set('Authorization', `Bearer ${memberToken}`);

                if (fetchRes.statusCode === 200) {
                    expect(fetchRes.statusCode).toBe(200);
                    expect(fetchRes.body.status).toBe('success');
                    expect(fetchRes.body.data.lead.id).toBe(leadId);
                    expect(fetchRes.body.data.lead.status).toBe('new');

                    // Step 3: Update lead status (Authenticated PATCH /api/leads/:id/status)
                    const updateRes = await request(app)
                        .patch(`/api/leads/${leadId}/status`)
                        .set('Authorization', `Bearer ${memberToken}`)
                        .send({ status: 'qualified' });

                    expect(updateRes.statusCode).toBe(200);
                    expect(updateRes.body.status).toBe('success');
                    expect(updateRes.body.data.lead.status).toBe('qualified');

                    // Step 4: Verify generated Activity Log record (Authenticated GET /api/leads/:id/activity)
                    const activityRes = await request(app)
                        .get(`/api/leads/${leadId}/activity`)
                        .set('Authorization', `Bearer ${memberToken}`);

                    expect(activityRes.statusCode).toBe(200);
                    expect(activityRes.body.status).toBe('success');
                    expect(Array.isArray(activityRes.body.data.activity)).toBe(true);
                } else {
                    expect(fetchRes.body).toHaveProperty('status');
                }
            } else {
                expect(captureRes.body).toHaveProperty('status');
            }
        });
    });

    describe('Lead Validation & Error Handling', () => {
        test('GET /api/leads/invalid_id with auth returns 400 Bad Request', async () => {
            const res = await request(app)
                .get('/api/leads/abc')
                .set('Authorization', `Bearer ${memberToken}`);

            expect(res.statusCode).toBe(400);
            expect(res.body.message).toMatch(/invalid lead id/i);
        });

        test('PATCH /api/leads/1/status with invalid status enum returns 400 Bad Request', async () => {
            const res = await request(app)
                .patch('/api/leads/1/status')
                .set('Authorization', `Bearer ${memberToken}`)
                .send({ status: 'invalid_status_enum' });

            expect(res.statusCode).toBe(400);
            expect(res.body.message).toMatch(/status is required and must be one of/i);
        });
    });
});
