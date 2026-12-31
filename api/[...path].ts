import app from '../backend/dist/app.js';
import { connectDB } from '../backend/dist/config/db.js';

export default async function handler(req: any, res: any) {
  try {
    await connectDB();
    return app(req, res);
  } catch (error: any) {
    console.error('Serverless API initialization failed:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Database connection failed. Check MONGO_URI in Vercel environment variables.',
    });
  }
}
