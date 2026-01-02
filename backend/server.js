import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import servicesRouter from './routes/services.js';
import clientsRouter from './routes/clients.js';
import bookingsRouter from './routes/bookings.js';
import authRouter from './routes/auth.js';
import reportsRouter from './routes/reports.js';
import dashboardRouter from './routes/dashboard.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: '*', credentials: false }));
app.use(express.json());
app.use(morgan('combined'));

app.get('/', (req, res) => {
  res.json({
    message: 'VelocitySphere IT Service Management API is online.',
    status: 'ok',
  });
});

app.use('/api/services', servicesRouter);
app.use('/api/clients', clientsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/auth', authRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/dashboard', dashboardRouter);

app.use((req, res) => {
  res.status(404).json({ message: 'Resource not found.' });
});

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  // eslint-disable-next-line no-console
  console.error('Unhandled error', err);
  res.status(500).json({ message: 'Unexpected error encountered.' });
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`API server listening on port ${PORT}`);
  });
}

export default app;
