import { io, Socket } from 'socket.io-client';
import { getAuthToken } from './client';

let socketInstance: Socket | null = null;

export function getSocket(): Socket | null {
  const token = getAuthToken();
  if (!token) return null;
  if (import.meta.env.PROD && !import.meta.env.VITE_SOCKET_URL) {
    return null;
  }

  if (!socketInstance) {
    const socketUrl = (
      import.meta.env.VITE_SOCKET_URL ||
      import.meta.env.VITE_API_BASE_URL ||
      '/'
    ).replace(/\/$/, '') || '/';
    socketInstance = io(socketUrl, {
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
