import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const BACKEND_ORIGIN = API_URL.replace(/\/api\/?$/, '');

let socketInstance = null;

export function getChatSocket() {
  const token = localStorage.getItem('pms_token');
  if (!token) return null;

  if (socketInstance) {
    // Re-authenticate if token changed
    if (socketInstance.auth?.token !== token) {
      socketInstance.auth = { token };
      socketInstance.disconnect().connect();
    } else if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io(BACKEND_ORIGIN, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1200,
  });

  return socketInstance;
}

export function disconnectChatSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
