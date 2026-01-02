import express from 'express';
import { db } from '../data/inMemoryStore.js';

const router = express.Router();

router.get('/', (req, res) => {
  const operationalPulse = db.reports.map((report) => ({
    id: report.id,
    title: report.title,
    value: report.value,
    description: report.description,
  }));

  return res.json(operationalPulse);
});

export default router;
