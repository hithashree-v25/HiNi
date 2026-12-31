import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';

// Route imports
import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import requirementRoutes from './routes/requirements.js';
import vendorRoutes from './routes/vendors.js';
import matchingRoutes from './routes/matching.js';
import bookingRoutes from './routes/bookings.js';
import budgetRoutes from './routes/budget.js';
import taskRoutes from './routes/tasks.js';
import guestRoutes from './routes/guests.js';
import proposalRoutes from './routes/proposals.js';
import organizationRoutes from './routes/organizations.js';
import mediaRoutes from './routes/media.js';
import notificationRoutes from './routes/notifications.js';
import aiRoutes from './routes/ai.js';

const app = express();
app.set('trust proxy', 1);

// Security and parser middlewares
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (config.allowedOrigins.includes(normalized) || config.allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads serving
const uploadsDir = process.env.VERCEL
  ? path.resolve('/tmp', config.storageLocalDir)
  : path.resolve(process.cwd(), config.storageLocalDir);
app.use('/uploads', express.static(uploadsDir));
app.use('/api/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'HiNi Event Management Platform API',
    version: '1.0.0',
    environment: config.nodeEnv,
    timestamp: new Date().toISOString()
  });
});

// Mount modular API routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/matching', matchingRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/budget', budgetRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/guests', guestRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);

// 404 handler for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler
app.use(errorHandler);

export default app;
