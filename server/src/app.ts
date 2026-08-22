import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { requestId } from './middleware/requestId';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth';
import { problemsRouter } from './modules/problems';
import { reviewsRouter } from './modules/review';

const app = express();

// ---------------------------------------------------------------------------
// Middleware pipeline: cors → rateLimit → json → requestId → routes
// ---------------------------------------------------------------------------
app.use(
  cors({
    origin:
      process.env.NODE_ENV === 'production'
        ? process.env.CLIENT_ORIGIN
        : 'http://localhost:5173',
    credentials: true,
  }),
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.use(express.json());
app.use(requestId);

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ data: { ok: true } });
});

app.use('/api/auth', authRouter);
app.use('/api/problems', problemsRouter);
app.use('/api/reviews', reviewsRouter);

// ---------------------------------------------------------------------------
// 404 + global error handler (must be last)
// ---------------------------------------------------------------------------
app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

app.use(errorHandler);

export { app };
