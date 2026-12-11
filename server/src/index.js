import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import classroomRoutes from './routes/classrooms.js';
import sessionRoutes from './routes/sessions.js';
import recordRoutes from './routes/records.js';
import runRoutes from './routes/run.js';

const app = express();

// Allow only explicitly configured frontend origins.
const allowedOrigins = new Set(
  [process.env.CLIENT_URL || 'http://localhost:5173', process.env.PREVIEW_CLIENT_URLS || '']
    .flatMap((value) => value.split(','))
    .map((value) => value.trim().replace(/\/$/, ''))
    .filter(Boolean)
);
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
}));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/classrooms', classroomRoutes);
app.use('/api/classrooms', sessionRoutes); // /api/classrooms/:id/session...
app.use('/api/records', recordRoutes);
app.use('/api/run', runRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Not found' }));

// Central error handler: routes just throw HttpError (or any error)
app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors)[0]?.message || 'Invalid data' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'That already exists' });
  }
  if (!err.expose) console.error(err);
  const status = err.status || 500;
  res.status(status).json({ message: err.expose ? err.message : 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
