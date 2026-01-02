import express from 'express';
import dayjs from 'dayjs';
import { api, db } from '../data/inMemoryStore.js';

const router = express.Router();

router.get('/', (req, res) => {
  res.json(db.clients);
});

router.post('/', (req, res) => {
  const {
    company,
    industry,
    contactName,
    contactEmail,
    status,
    notes,
  } = req.body;

  if (!company || !industry || !contactName || !contactEmail || !status) {
    return res.status(400).json({ message: 'All required fields must be supplied.' });
  }

  const record = api.addRecord(db.clients, {
    company,
    industry,
    contactName,
    contactEmail,
    status,
    notes: notes || '',
  });

  return res.status(201).json(record);
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const {
    company,
    industry,
    contactName,
    contactEmail,
    status,
    notes,
  } = req.body;

  const record = api.updateRecord(db.clients, id, {
    company,
    industry,
    contactName,
    contactEmail,
    status,
    notes: notes || '',
  });

  if (!record) {
    return res.status(404).json({ message: 'Client not found.' });
  }

  db.bookings
    .filter((booking) => booking.clientId === id)
    .forEach((booking) => {
      booking.clientName = record.company;
      booking.updatedAt = dayjs().toISOString();
    });

  return res.json(record);
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const removed = api.removeRecord(db.clients, id);
  if (!removed) {
    return res.status(404).json({ message: 'Client not found.' });
  }

  db.bookings = db.bookings.filter((booking) => booking.clientId !== id);

  return res.json({ message: 'Client deleted.' });
});

export default router;
