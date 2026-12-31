import http from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import app from './app.js';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';
import { User, IUser } from './models/User.js';
import { canUserAccessEvent } from './middleware/rbac.js';

interface AuthenticatedSocket extends Socket {
  user?: IUser;
}

function extractSocketToken(socket: Socket): string | undefined {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }
  const headerAuth = socket.handshake.headers.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    return headerAuth.split(' ')[1];
  }
  const cookieHeader = socket.handshake.headers.cookie;
  if (typeof cookieHeader === 'string') {
    const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }
  return undefined;
}

export function configureSocketIO(httpServer: http.Server): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: config.allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
  });

  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, config.jwtSecret) as { id: string };
      const user = await User.findById(decoded.id);
      if (!user || user.status !== 'active') {
        return next(new Error('Invalid or inactive user'));
      }
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const user = socket.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.join(`user:${user._id.toString()}`);

    socket.on('join-event', async (eventId: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
      try {
        if (!eventId) {
          ack?.({ ok: false, error: 'Event ID is required' });
          return;
        }
        const allowed = await canUserAccessEvent(user, eventId, 'view');
        if (!allowed) {
          ack?.({ ok: false, error: 'Forbidden: You do not have access to this event room' });
          socket.emit('room-error', { eventId, message: 'Forbidden: No access to event room' });
          return;
        }
        socket.join(eventId.toString());
        ack?.({ ok: true });
      } catch (err: any) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('leave-event', (eventId: string) => {
      if (eventId) {
        socket.leave(eventId.toString());
      }
    });
  });

  return io;
}

const server = http.createServer(app);
const io = configureSocketIO(server);
app.set('io', io);

const startServer = async () => {
  try {
    await connectDB();
    server.listen(config.port, () => {
      console.log(`🚀 HiNi Backend Server running on port ${config.port} (${config.nodeEnv})`);
      console.log(`🌐 Client URL: ${config.clientUrl}`);
    });
  } catch (error: any) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
