import { io } from 'socket.io-client';

const WS_URL = import.meta.env.VITE_WS_URL || undefined; // undefined = same origin

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(WS_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 6000,
      randomizationFactor: 0.35,
      timeout: 12000,
    });
  }
  return socketInstance;
}

export function emitAck(event, payload = {}, timeoutMs = 8000) {
  const sock = getSocket();
  return new Promise((resolve) => {
    if (!sock.connected) {
      return resolve({ ok: false, offline: true, error: 'Đang kết nối lại máy chủ, vui lòng thử lại sau giây lát.' });
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ ok: false, error: 'Máy chủ phản hồi chậm, vui lòng thử lại.' });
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
