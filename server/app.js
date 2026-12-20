import cors from 'cors';
import express from 'express';
import apiRoutes from './routes/api.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, '');
const configuredOrigins = (process.env.CLIENT_URL ?? '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);
const allowedOrigins = new Set([
  'https://accessaudit-9cbn.vercel.app',
  'http://localhost:5173',
  ...configuredOrigins
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
      callback(null, true);
      return;
    }

    const error = new Error('Origin is not allowed by CORS.');
    error.status = 403;
    callback(error);
  }
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ success: true, data: { status: 'ok' } });
});

app.use('/api', apiRoutes);

app.use((_request, response) => {
  response.status(404).json({
    success: false,
    error: { message: 'Route not found.' }
  });
});

app.use(errorHandler);

export default app;
