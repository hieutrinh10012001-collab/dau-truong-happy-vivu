import { io } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || undefined; // undefined = same origin

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(WS_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
      timeout: 5000,
    });
  }
  return socketInstance;
}

export function emitAck(event, payload = {}, timeoutMs = 4500) {
  const sock = getSocket();
  return new Promise((resolve) => {
    if (!sock.connected) {
      return resolve({ ok: false, offline: true, error: 'Chưa kết nối được tới máy chủ WebSocket.' });
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ ok: false, error: 'Hết thời gian phản hồi từ máy chủ.' });
      }
    }, timeoutMs);

    sock.emit(event, payload, (res) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(res || { ok: true });
      }
    });
  });
}
