import express from 'express';
import dayjs from 'dayjs';
import { api, db } from '../data/inMemoryStore.js';

const router = express.Router();

const hydrateBooking = (payload) => {
  const service = db.services.find((item) => item.id === payload.serviceId);
  const client = db.clients.find((item) => item.id === payload.clientId);

  if (!service) {
    throw new Error('Service not found.');
  }

  if (!client) {
    throw new Error('Client not found.');
  }

  if (!payload.team || !payload.start || !payload.end || !payload.status) {
    throw new Error('All required fields must be supplied.');
  }

  const start = dayjs(payload.start);
  const end = dayjs(payload.end);

  if (!start.isValid() || !end.isValid() || !end.isAfter(start)) {
    throw new Error('Invalid scheduling window.');
  }

  return {
    serviceId: service.id,
    serviceName: service.name,
    clientId: client.id,
    clientName: client.company,
    team: payload.team,
    start: start.toISOString(),
    end: end.toISOString(),
    status: payload.status,
    details: payload.details || '',
  };
};

router.get('/', (req, res) => {
  res.json(db.bookings);
});

router.post('/', (req, res) => {
  try {
    const bookingPayload = hydrateBooking(req.body);
    const record = api.addRecord(db.bookings, bookingPayload);
    return res.status(201).json(record);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  try {
    const bookingPayload = hydrateBooking(req.body);
    const record = api.updateRecord(db.bookings, id, bookingPayload);
    if (!record) {
      return res.status(404).json({ message: 'Booking not found.' });
    }
    return res.json(record);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const removed = api.removeRecord(db.bookings, id);
  if (!removed) {
    return res.status(404).json({ message: 'Booking not found.' });
  }
  return res.json({ message: 'Booking deleted.' });
});

export default router;
