import { io } from 'socket.io-client';

function resolveApiUrl() {
  const raw = (import.meta.env.VITE_API_URL || '').trim();
  if (!raw) {
    return import.meta.env.DEV ? 'http://localhost:5000/api' : '/api';
  }
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

const API_URL = resolveApiUrl();
export const BACKEND_ORIGIN = API_URL.startsWith('http') ? API_URL.replace(/\/api\/?$/, '') : '';

const SOCKET_ORIGIN =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000' : API_URL.startsWith('http') ? BACKEND_ORIGIN : '');

let socketInstance = null;

export function getChatSocket() {
  const token = localStorage.getItem('pms_token');
  if (!token || !SOCKET_ORIGIN) return null;

  if (socketInstance) {
    if (socketInstance.auth?.token !== token) {
      socketInstance.auth = { token };
      socketInstance.disconnect().connect();
    } else if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io(SOCKET_ORIGIN, {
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
