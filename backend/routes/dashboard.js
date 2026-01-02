import express from 'express';
import { api } from '../data/inMemoryStore.js';

const router = express.Router();

router.get('/', (req, res) => {
  const snapshot = api.getDashboardSnapshot();
  res.json(snapshot);
});

export default router;
