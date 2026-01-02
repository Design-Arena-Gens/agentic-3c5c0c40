import request from 'supertest';
import app from '../server.js';
import { db } from '../data/inMemoryStore.js';

describe('VelocitySphere API smoke tests', () => {
  it('returns dashboard snapshot', async () => {
    const response = await request(app).get('/api/dashboard');
    expect(response.status).toBe(200);
    expect(response.body.services).toBeDefined();
    expect(response.body.clients).toBeDefined();
  });

  it('lists existing services', async () => {
    const response = await request(app).get('/api/services');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
  });

  it('creates a new client then schedules a booking', async () => {
    const clientPayload = {
      company: 'Orbit Labs',
      industry: 'Technology',
      contactName: 'Ivy Mills',
      contactEmail: 'ivy@orbitlabs.dev',
      status: 'Active',
      notes: 'Automation-first rollout.',
    };

    const clientResponse = await request(app).post('/api/clients').send(clientPayload);
    expect(clientResponse.status).toBe(201);
    const newClient = clientResponse.body;

    const service = db.services[0];

    const bookingPayload = {
      serviceId: service.id,
      clientId: newClient.id,
      team: 'Implementation Pod',
      start: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      end: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      status: 'Scheduled',
      details: 'Kickoff session',
    };

    const bookingResponse = await request(app).post('/api/bookings').send(bookingPayload);
    expect(bookingResponse.status).toBe(201);
    expect(bookingResponse.body.clientName).toBe(clientPayload.company);
  });
});
