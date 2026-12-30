import { io, Socket } from 'socket.io-client';
import { getAuthToken } from './client';

let socketInstance: Socket | null = null;

export function getSocket(): Socket | null {
  const token = getAuthToken();
  if (!token) return null;

  if (!socketInstance) {
    socketInstance = io('/', {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
