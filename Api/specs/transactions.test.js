const supertest = require('supertest');
const app = require('../app');
const db = require('../db/connect-test');
const User = require('../models/user');
const Company = require('../models/company');
const Transaction = require('../models/transaction');
const { genereteAuthToken } = require('../helpers/auth');

const agent = supertest.agent(app);

let company;
let user1;
let user2;
let user1Token;
let user2Token;
let transaction1;

beforeAll(async () => await db.connect());

beforeEach(async () => {
    await db.clear();

    company = await new Company({
        name: 'Test Company',
        lang: 'IT',
        country: 'IT'
    }).save();

    user1 = await new User({
        email: 'user1@test.com',
        password: 'password123',
        name: 'User',
        lastname: 'One',
        active: true,
        company: {
            id: company.id,
            name: company.name,
            roles: ['user']
        }
    }).save();
    user1Token = genereteAuthToken(user1).token;

    user2 = await new User({
        email: 'user2@test.com',
        password: 'password123',
        name: 'User',
        lastname: 'Two',
        active: true,
        company: {
            id: company.id,
            name: company.name,
            roles: ['user']
        }
    }).save();
    user2Token = genereteAuthToken(user2).token;

    transaction1 = await new Transaction({
        description: 'Spesa Iniziale',
        amount: 15.50,
        type: 'EXPENSE',
        date: new Date().toISOString(),
        category: 'Cibo',
        user: user1.id
    }).save();
});

afterEach(() => jest.clearAllMocks());
afterAll(async () => await db.close());

describe('Transactions API (/transactions)', () => {

    describe('POST /transactions', () => {
        test('Should successfully create a transaction', () => {
            const payload = {
                description: 'Stipendio Giugno',
                amount: 1500.00,
                type: 'INCOME',
                date: new Date().toISOString(),
                category: 'Lavoro'
            };

            return agent
                .post('/transactions')
                .set('Cookie', `accessToken=${user1Token}`)
                .send(payload)
                .expect(200)
                .then(res => {
                    expect(res.body).toEqual(expect.objectContaining({
                        _id: expect.any(String),
                        description: payload.description,
                        amount: payload.amount,
                        type: payload.type,
                        user: user1.id
                    }));
                });
        });

        test('Should return 400 when required fields are missing', () => {
            const invalidPayload = {
                description: 'Manca amount e type',
                date: new Date().toISOString()
            };

            return agent
                .post('/transactions')
                .set('Cookie', `accessToken=${user1Token}`)
                .send(invalidPayload)
                .expect(400);
        });

        test('Should return 401 if user is not authenticated', () => {
            return agent
                .post('/transactions')
                .send({
                    description: 'Non autorizzato',
                    amount: 50.00,
                    type: 'EXPENSE',
                    date: new Date().toISOString()
                })
                .expect(401);
        });
    });

    describe('GET /transactions', () => {
        test('Should retrieve only transactions owned by the authenticated user', async () => {
            await new Transaction({
                description: 'Spesa Utente 2',
                amount: 99.90,
                type: 'EXPENSE',
                date: new Date().toISOString(),
                user: user2.id
            }).save();

            await agent
                .get('/transactions')
                .set('Cookie', `accessToken=${user1Token}`)
                .expect(200)
                .then(res => {
                    expect(res.body.length).toBe(1);
                    expect(res.body[0]._id).toBe(transaction1.id);
                    expect(res.body[0].description).toBe('Spesa Iniziale');
                });
        });
    });

    describe('GET /transactions/:id', () => {
        test('Should retrieve the transaction if owned by the user', () => {
            return agent
                .get(`/transactions/${transaction1.id}`)
                .set('Cookie', `accessToken=${user1Token}`)
                .expect(200)
                .then(res => {
                    expect(res.body._id).toBe(transaction1.id);
                });
        });

        test('Should return 401 if trying to get another user\'s transaction', () => {
            return agent
                .get(`/transactions/${transaction1.id}`)
                .set('Cookie', `accessToken=${user2Token}`)
                .expect(401);
        });

        test('Should return 404 if transaction does not exist', () => {
            return agent
                .get('/transactions/507f1f77bcf86cd799439011')
                .set('Cookie', `accessToken=${user1Token}`)
                .expect(404);
        });
    });

    describe('PATCH /transactions/:id', () => {
        test('Should update transaction fields successfully', () => {
            const updateData = {
                description: 'Spesa Iniziale Aggiornata',
                amount: 20.00
            };

            return agent
                .patch(`/transactions/${transaction1.id}`)
                .set('Cookie', `accessToken=${user1Token}`)
                .send(updateData)
                .expect(200)
                .then(res => {
                    expect(res.body.description).toBe(updateData.description);
                    expect(res.body.amount).toBe(updateData.amount);
                });
        });

        test('Should return 401 if updating another user\'s transaction', () => {
            return agent
                .patch(`/transactions/${transaction1.id}`)
                .set('Cookie', `accessToken=${user2Token}`)
                .send({ description: 'Hacker' })
                .expect(401);
        });
    });

    describe('DELETE /transactions/:id', () => {
        test('Should delete (soft-delete) the transaction successfully', async () => {
            await agent
                .delete(`/transactions/${transaction1.id}`)
                .set('Cookie', `accessToken=${user1Token}`)
                .expect(200)
                .then(res => {
                    expect(res.body.message).toBe('Transaction deleted successfully');
                });

            await agent
                .get('/transactions')
                .set('Cookie', `accessToken=${user1Token}`)
                .expect(200)
                .then(res => {
                    expect(res.body.length).toBe(0);
                });
        });

        test('Should return 401 if deleting another user\'s transaction', () => {
            return agent
                .delete(`/transactions/${transaction1.id}`)
                .set('Cookie', `accessToken=${user2Token}`)
                .expect(401);
        });
    });
});
