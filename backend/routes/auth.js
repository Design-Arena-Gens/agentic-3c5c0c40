import express from 'express';
import { api, db } from '../data/inMemoryStore.js';

const router = express.Router();

const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role || 'Member',
});

router.post('/register', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required.' });
  }

  const exists = db.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const record = api.addRecord(db.users, {
    name,
    email,
    password,
    role: 'Member',
  });

  return res.status(201).json({
    message: 'Registration successful. You can now sign in.',
    user: sanitizeUser(record),
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = db.users.find((entry) => entry.email.toLowerCase() === email.toLowerCase());
  if (!user || user.password !== password) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  return res.json({
    message: 'Authenticated successfully.',
    user: sanitizeUser(user),
  });
});

export default router;
