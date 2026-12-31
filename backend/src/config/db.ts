import mongoose from 'mongoose';
import { config } from './env.js';

let cachedPromise: Promise<typeof mongoose> | null = null;

export const connectDB = async (): Promise<typeof mongoose> => {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(config.mongoUri, {
        serverSelectionTimeoutMS: 5000
      })
      .then(conn => {
        console.log(`🌿 MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch(error => {
        cachedPromise = null;
        console.error(`❌ MongoDB Connection Error: ${error.message}`);
        if (config.nodeEnv === 'production' && !process.env.VERCEL) {
          process.exit(1);
        }
        throw error;
      });
  }

  return cachedPromise;
};
