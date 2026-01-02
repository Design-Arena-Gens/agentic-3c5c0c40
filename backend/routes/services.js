import express from 'express';
import dayjs from 'dayjs';
import { api, db } from '../data/inMemoryStore.js';

const router = express.Router();

router.get('/', (req, res) => {
  res.json(db.services);
});

router.post('/', (req, res) => {
  const {
    name,
    category,
    tier,
    slaHours,
    status,
    description,
  } = req.body;

  if (!name || !category || !tier || !slaHours || !status) {
    return res.status(400).json({ message: 'All required fields must be supplied.' });
  }

  const record = api.addRecord(db.services, {
    name,
    category,
    tier,
    slaHours: Number(slaHours),
    status,
    description: description || '',
  });

  return res.status(201).json(record);
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const {
    name,
    category,
    tier,
    slaHours,
    status,
    description,
  } = req.body;

  const record = api.updateRecord(db.services, id, {
    name,
    category,
    tier,
    slaHours: Number(slaHours),
    status,
    description: description || '',
  });

  if (!record) {
    return res.status(404).json({ message: 'Service not found.' });
  }

  db.bookings
    .filter((booking) => booking.serviceId === id)
    .forEach((booking) => {
      booking.serviceName = record.name;
      booking.updatedAt = dayjs().toISOString();
    });

  return res.json(record);
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const removed = api.removeRecord(db.services, id);
  if (!removed) {
    return res.status(404).json({ message: 'Service not found.' });
  }

  db.bookings = db.bookings.filter((booking) => booking.serviceId !== id);

  return res.json({ message: 'Service deleted.' });
});

export default router;
