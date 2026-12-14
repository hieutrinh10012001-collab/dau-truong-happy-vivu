import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { HAPPY_VIVU_STAFF_PHOTOS } from './staffPhotos.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const PORT = Number(process.env.PORT) || 3001;
const PUBLIC_URL = process.env.PUBLIC_URL || 'https://dautruong.happyvivu.com';
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 1e6,
  pingInterval: 25000,
  pingTimeout: 20000,
  connectTimeout: 10000,
  perMessageDeflate: false, // Lower CPU overhead at 100+ concurrent players
});

const ROUNDS_META = [
  { id: 1, key: 'memory1', name: 'Lật Thẻ 4×4', defaultQuota: 50 },
  { id: 2, key: 'lines98', name: 'Bi Màu 98', defaultQuota: 25 },
  { id: 3, key: 'tetris', name: 'Tetris Sprint', defaultQuota: 15 },
  { id: 4, key: 'onet', name: 'Nối Hình', defaultQuota: 10 },
  { id: 5, key: 'goldminer', name: 'Đào Vàng Happy Vivu', defaultQuota: 5 },
  { id: 6, key: 'jigsaw', name: 'Ghép Tranh', defaultQuota: 3 },
];

const BOT_NAMES = [
  'Anh Khoa Nguyễn', 'Trường Bùi Văn', 'Thái Hồ Phương', 'Triệu Sơn D.I.Y', 'Merasilm',
  'Vinh Kacer', 'Toàn Châu', 'Hà Nguyễn', 'Kenti', 'Huyền La', 'Hoàng Trần', 'Minh Sang',
  'Lâm Nguyễn', 'Thái Hòa Đỗ', 'Hùng Nguyễn Thanh', 'Minh Đức', 'Hoàng Nguyễn Việt',
  'JayKy Trương', 'Nhật Anh Lê Công', 'Duyên Cam', 'Sving', 'Huy Nguyễn', 'Duy Phương',
  'Quy Van', 'Lê Minh Thuận', 'GMH_Aker', 'Phạm Hồng Cường', 'Tuấn Nguyễn Thái',
  'Nguyễn Quang Tuấn', 'Kati', 'Sơn Thiên', 'Yim Elwood', 'Lan Nhi', 'Vũ Minh',
  'Ngọc Hoàng', 'Bùi Thị Hương Giang', 'Thùy Linh Hoàng', 'Ngọc Thảo', 'Hải Đăng Nguyễn',
];

const COLORS = [
  '#ff6b1a', '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b',
  '#ec4899', '#06b6d4', '#ef4444', '#6366f1', '#14b8a6',
];

const DEFAULT_SETTINGS = {
  botCount: 0, // Pure real online players by default; Host can add AI bots in Custom Room
  maxPlayers: 100,
  roundDuration: 300,
  allowGuests: true,
  memory1Pairs: 8,
  lines98Target: 250,
  lines98Colors: 7,
  tetrisTarget: 15,
  onetSize: '12x8',
  onetGravity: true,
  goldTarget: 1200,
  goldDiamonds: true,
  goldPigs: true,
  goldTnt: true,
  jigsawGrid: 8,
};

// Vòng 5 (Jigsaw Shift) uses Happy Vivu staff photos streamed directly from AppSheet (with Vietnam landmarks fallback)
const FALLBACK_LANDMARKS = [
  { name: 'Vịnh Hạ Long', url: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80' },
  { name: 'Phố Cổ Hội An', url: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80' },
  { name: 'Cầu Vàng Đà Nẵng', url: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80' },
];
const JIGSAW_PHOTOS = HAPPY_VIVU_STAFF_PHOTOS;

/** @type {Map<string, any>} */
const rooms = new Map();

// Bounded in-memory cache for the 10 Vietnam landmark JPEGs (prevents 100x upstream fetches)
/** @type {Map<number, { buf: Buffer, contentType: string, cachedAt: number }>} */
const imageCache = new Map();
const IMAGE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const ROOM_IDLE_TTL_MS = 2 * 60 * 60 * 1000; // Clean up abandoned rooms after 2 hours
const ENDED_ROOM_TTL_MS = 30 * 60 * 1000;    // Clean up finished rooms after 30 minutes
const startedAt = Date.now();

function generatePin() {
  for (let i = 0; i < 30; i++) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    if (!rooms.has(pin)) return pin;
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

function getInitials(name = 'HV') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'HV'
  );
}

function getRoundQuota(roundIndex) {
  const meta = ROUNDS_META[roundIndex] || ROUNDS_META[0];
  return meta.defaultQuota;
}

function spawnBots(count) {
  const bots = [];
  for (let i = 0; i < count; i++) {
    const base = BOT_NAMES[i % BOT_NAMES.length];
    const suffix = i >= BOT_NAMES.length ? ` ${Math.floor(i / BOT_NAMES.length) + 1}` : '';
    const name = `${base}${suffix}`;
    bots.push({
      id: `bot-${i + 1}`,
      socketId: null,
      name,
      initials: getInitials(name),
      color: COLORS[i % COLORS.length],
      avatarId: null,
      avatarImg: null,
      isBot: true,
      isGuest: false,
      connected: true,
      alive: true,
      banned: false,
      status: 'playing',
      progress: 0,
      roundTime: null,
      totalTime: 0,
      roundsCleared: 0,
      skill: 0.5 + Math.random() * 0.9,
    });
  }
  return bots;
}

function serializeRoom(room) {
  const allPlayers = Array.from(room.players.values());
  const quota = getRoundQuota(room.roundIndex, allPlayers.length);
  const alive = allPlayers.filter((p) => p.alive && !p.banned).length;
  const done = allPlayers.filter((p) => p.alive && !p.banned && p.status === 'done').length;
  const solving = Math.max(0, alive - done);
  const eliminated = Math.max(0, allPlayers.length - alive);

  const ranked = [...allPlayers]
    .filter((p) => p.alive && !p.banned)
    .sort((a, b) => {
      if (a.status === 'done' && b.status !== 'done') return -1;
      if (b.status === 'done' && a.status !== 'done') return 1;
      if (a.status === 'done' && b.status === 'done') {
        return (a.roundTime ?? 999) - (b.roundTime ?? 999);
      }
      return b.progress - a.progress;
    });

  const finalTop10 = [...allPlayers]
    .filter((p) => !p.banned)
    .sort((a, b) => {
      if (b.roundsCleared !== a.roundsCleared) return b.roundsCleared - a.roundsCleared;
      const ta = a.totalTime > 0 ? a.totalTime : 9999;
      const tb = b.totalTime > 0 ? b.totalTime : 9999;
      return ta - tb;
    })
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      name: p.name,
      initials: p.initials,
      color: p.color,
      avatarUrl: p.avatarUrl || null,
      isBot: p.isBot,
      roundsCleared: p.roundsCleared,
      totalTime: p.totalTime,
    }));

  // Keep lightweight HTTPS avatar URLs (e.g. Google profile photos); strip heavy base64 strings
  const participants = allPlayers.map((p, idx) => ({
    id: p.id,
    slot: idx + 1,
    name: p.name,
    initials: p.initials,
    color: p.color,
    avatarUrl: p.avatarUrl || null,
    googleVerified: Boolean(p.googleVerified),
    isBot: p.isBot,
    isGuest: p.isGuest,
    connected: p.connected,
    alive: p.alive,
    banned: p.banned,
    status: p.status,
    progress: p.progress,
    roundTime: p.roundTime,
    totalTime: p.totalTime,
    roundsCleared: p.roundsCleared,
  }));

  return {
    pin: room.pin,
    settings: room.settings,
    roundIndex: room.roundIndex,
    roundPhase: room.roundPhase,
    timeLeft: room.timeLeft,
    tournamentFinished: room.tournamentFinished,
    jigsawImageIndex: room.jigsawImageIndex,
    jigsawImageName: JIGSAW_PHOTOS[room.jigsawImageIndex]?.name || 'Nhân sự Happy Vivu',
    stats: {
      total: allPlayers.length,
      alive,
      done,
      solving,
      eliminated,
      quota,
    },
    participants,
    top15: ranked.slice(0, 15).map((p) => ({
      id: p.id,
      name: p.name,
      initials: p.initials,
      color: p.color,
      avatarUrl: p.avatarUrl || null,
      isBot: p.isBot,
      status: p.status,
      progress: p.progress,
      roundTime: p.roundTime,
      totalTime: p.totalTime,
    })),
    finalTop10,
  };
}

function broadcastRoom(room) {
  room.lastActivityAt = Date.now();
  if (room.broadcastTimer) {
    clearTimeout(room.broadcastTimer);
    room.broadcastTimer = null;
  }
  io.to(`room:${room.pin}`).emit('room:state', serializeRoom(room));
}

// Coalesce high-frequency progress updates (max 4 broadcasts/sec per room at 100 CCU)
function scheduleBroadcastRoom(room, delayMs = 250) {
  room.lastActivityAt = Date.now();
  if (room.broadcastTimer) return;
  room.broadcastTimer = setTimeout(() => {
    room.broadcastTimer = null;
    if (rooms.has(room.pin)) {
      io.to(`room:${room.pin}`).emit('room:state', serializeRoom(room));
    }
  }, delayMs);
}

function getElapsedSeconds(room) {
  if (!room.roundStartedAt) return 0;
  const activeMs = room.roundPhase === 'running' ? Date.now() - room.roundStartedAt : 0;
  return Math.max(0.5, (room.pausedElapsed + activeMs) / 1000);
}

function startRoomTicker(room) {
  stopRoomTicker(room);
  room.tickInterval = setInterval(() => {
    if (room.roundPhase !== 'running') return;

    room.timeLeft = Math.max(0, room.timeLeft - 1);

    // Optional AI bot simulation when Host configured bots > 0
    const allPlayers = Array.from(room.players.values());
    const quota = getRoundQuota(room.roundIndex, allPlayers.length);
    let doneCount = allPlayers.filter((p) => p.alive && !p.banned && p.status === 'done').length;
    const maxBotDone = Math.max(1, quota - 1);
    const elapsed = getElapsedSeconds(room);

    for (const p of allPlayers) {
      if (!p.isBot || !p.alive || p.banned || p.status === 'done') continue;
      const step = (1.2 + Math.random() * 1.9) * p.skill;
      const next = Math.round(p.progress + step);
      if (next >= 100) {
        if (doneCount >= maxBotDone) {
          p.progress = 98;
        } else {
          doneCount++;
          const rt = Math.max(12, elapsed + Math.random() * 0.7);
          p.progress = 100;
          p.status = 'done';
          p.roundTime = rt;
          p.totalTime += rt;
          p.roundsCleared = Math.max(p.roundsCleared, room.roundIndex + 1);
        }
      } else {
        p.progress = next;
      }
    }

    if (room.timeLeft <= 0) {
      room.roundPhase = 'ended';
      stopRoomTicker(room);
      io.to(`room:${room.pin}`).emit('room:round_ended', {
        roundIndex: room.roundIndex,
        state: serializeRoom(room),
      });
    }

    broadcastRoom(room);
  }, 1000);
}

function stopRoomTicker(room) {
  if (room.tickInterval) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
}

function createRoomObject(settingsInput = {}, customPin = null) {
  const pin = customPin && /^\d{6}$/.test(customPin) && !rooms.has(customPin) ? customPin : generatePin();
  const settings = { ...DEFAULT_SETTINGS, ...settingsInput };
  const players = new Map();

  if (settings.botCount > 0) {
    for (const b of spawnBots(Math.min(500, settings.botCount))) {
      players.set(b.id, b);
    }
  }

  const room = {
    pin,
    hostSocketId: null,
    settings,
    roundIndex: 0,
    roundPhase: 'idle',
    timeLeft: settings.roundDuration,
    roundStartedAt: null,
    pausedElapsed: 0,
    tournamentFinished: false,
    jigsawImageIndex: Math.floor(Math.random() * JIGSAW_PHOTOS.length),
    players,
    tickInterval: null,
    broadcastTimer: null,
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
  };

  rooms.set(pin, room);
  return room;
}

function closeAndDestroyRoom(room, message = 'Host đã đóng hoặc hủy phòng thi đấu này.') {
  if (!room || !rooms.has(room.pin)) return;
  stopRoomTicker(room);
  if (room.broadcastTimer) {
    clearTimeout(room.broadcastTimer);
    room.broadcastTimer = null;
  }
  if (room.hostDisconnectTimer) {
    clearTimeout(room.hostDisconnectTimer);
    room.hostDisconnectTimer = null;
  }
  io.to(`room:${room.pin}`).emit('room:closed', {
    title: 'Bạn đã rời khỏi phòng đấu',
    message,
  });
  rooms.delete(room.pin);
}

// Periodic 24/7 Garbage Collector: cleans up abandoned/finished rooms & expired image cache
setInterval(() => {
  const now = Date.now();
  for (const [pin, room] of rooms.entries()) {
    const activeHumans = Array.from(room.players.values()).filter((p) => !p.isBot && p.connected).length;
    const idleMs = now - (room.lastActivityAt || room.createdAt);
    const shouldExpireEnded = room.tournamentFinished && idleMs > ENDED_ROOM_TTL_MS;
    const shouldExpireIdle = activeHumans === 0 && idleMs > ROOM_IDLE_TTL_MS;
    if (shouldExpireEnded || shouldExpireIdle) {
      stopRoomTicker(room);
      if (room.broadcastTimer) clearTimeout(room.broadcastTimer);
      rooms.delete(pin);
    }
  }
  for (const [idx, entry] of imageCache.entries()) {
    if (now - entry.cachedAt > IMAGE_CACHE_TTL_MS) {
      imageCache.delete(idx);
    }
  }
}, 10 * 60 * 1000).unref();

// Rooms are created on demand by Host Command Center (no public hardcoded demo PIN)

// REST API endpoints
app.get('/api/jigsaw-image/:idx', async (req, res) => {
  const rawIdx = Number(req.params.idx);
  const idx = Number.isFinite(rawIdx)
    ? ((Math.floor(rawIdx) % JIGSAW_PHOTOS.length) + JIGSAW_PHOTOS.length) % JIGSAW_PHOTOS.length
    : 0;

  const cached = imageCache.get(idx);
  if (cached && Date.now() - cached.cachedAt < IMAGE_CACHE_TTL_MS) {
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.send(cached.buf);
  }

  const target = JIGSAW_PHOTOS[idx];
  try {
    if (target.localPath) {
      const localFile = path.join(ROOT_DIR, 'public', target.localPath);
      if (fs.existsSync(localFile)) {
        const buf = fs.readFileSync(localFile);
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('Access-Control-Allow-Origin', '*');
        return res.send(buf);
      }
    }
    let upstream = await fetch(target.url, { signal: AbortSignal.timeout(9000) });
    if (!upstream.ok) {
      // Fallback gracefully if an upstream AppSheet image is temporarily unavailable
      const fb = FALLBACK_LANDMARKS[idx % FALLBACK_LANDMARKS.length];
      upstream = await fetch(fb.url, { signal: AbortSignal.timeout(8000) });
    }
    if (!upstream.ok) return res.status(502).send('Failed to load staff image');
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await upstream.arrayBuffer());
    // Keep cache bounded to 20 most recent images (~3 MB RAM max) for 24/7 stability
    if (imageCache.size >= 20) {
      const oldestKey = imageCache.keys().next().value;
      if (oldestKey !== undefined) imageCache.delete(oldestKey);
    }
    imageCache.set(idx, { buf, contentType, cachedAt: Date.now() });
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.send(buf);
  } catch {
    return res.status(502).send('Error fetching staff image');
  }
});

app.get('/api/config', (_req, res) => {
  res.json({
    googleClientId: GOOGLE_CLIENT_ID,
  });
});

app.post('/api/auth/google', async (req, res) => {
  try {
    const { accessToken, credential } = req.body || {};

    if (credential) {
      const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (!r.ok) return res.status(401).json({ ok: false, error: 'Token Google không hợp lệ.' });
      const data = await r.json();
      if (GOOGLE_CLIENT_ID && data.aud !== GOOGLE_CLIENT_ID) {
        return res.status(401).json({ ok: false, error: 'Sai Google Client ID.' });
      }
      return res.json({
        ok: true,
        user: {
          name: data.name || data.email?.split('@')[0] || 'Google User',
          email: data.email || '',
          picture: data.picture || null,
          googleVerified: true,
        },
      });
    }

    if (accessToken) {
      const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!r.ok) return res.status(401).json({ ok: false, error: 'Không thể xác thực tài khoản Google.' });
      const data = await r.json();
      return res.json({
        ok: true,
        user: {
          name: data.name || data.email?.split('@')[0] || 'Google User',
          email: data.email || '',
          picture: data.picture || null,
          googleVerified: true,
        },
      });
    }

    return res.status(400).json({ ok: false, error: 'Thiếu thông tin xác thực Google.' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Lỗi kết nối máy chủ xác thực Google.' });
  }
});

const sendHealth = (_req, res) => {
  const mem = process.memoryUsage();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    service: 'Đấu Trường Happy Vivu Online',
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
    activeRooms: rooms.size,
    onlineConnections: io.engine.clientsCount,
    memoryMB: Math.round(mem.rss / (1024 * 1024)),
  });
};

app.get('/api/health', sendHealth);
app.head('/api/health', (_req, res) => res.status(200).end());
app.get('/healthz', sendHealth);

// Beacon endpoint so closing/leaving the Host browser tab cancels the room immediately
app.post('/api/host-leave', express.text({ type: '*/*' }), (req, res) => {
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const pin = String(body.pin || '').trim();
    const room = rooms.get(pin);
    if (room) {
      closeAndDestroyRoom(room, 'Host đã đóng hoặc hủy phòng thi đấu này.');
    }
  } catch {
    // ignore malformed beacon
  }
  res.status(204).end();
});

app.get('/api/rooms', (_req, res) => {
  const list = Array.from(rooms.values()).map((r) => ({
    pin: r.pin,
    players: r.players.size,
    maxPlayers: r.settings.maxPlayers,
    roundIndex: r.roundIndex,
    roundPhase: r.roundPhase,
    allowGuests: r.settings.allowGuests,
  }));
  res.json({ rooms: list });
});

// Socket.IO Real-time Multiplayer Events
io.on('connection', (socket) => {
  socket.on('host:create_room', (payload = {}, cb = () => {}) => {
    // If this host socket previously owned an active room, cancel it cleanly before opening a new one
    if (socket.data?.hostPin && rooms.has(socket.data.hostPin)) {
      const oldRoom = rooms.get(socket.data.hostPin);
      if (oldRoom && oldRoom.hostSocketId === socket.id) {
        closeAndDestroyRoom(oldRoom, 'Host đã đóng hoặc hủy phòng thi đấu này.');
      }
    }
    const room = createRoomObject(payload.settings || {});
    room.hostSocketId = socket.id;
    socket.join(`room:${room.pin}`);
    socket.data.hostPin = room.pin;
    cb({ ok: true, pin: room.pin, state: serializeRoom(room) });
  });

  socket.on('host:attach', ({ pin } = {}, cb = () => {}) => {
    const room = rooms.get(String(pin));
    if (!room) return cb({ ok: false, error: 'Phòng không tồn tại hoặc đã đóng.' });
    if (room.hostDisconnectTimer) {
      clearTimeout(room.hostDisconnectTimer);
      room.hostDisconnectTimer = null;
    }
    room.hostSocketId = socket.id;
    socket.join(`room:${room.pin}`);
    socket.data.hostPin = room.pin;
    cb({ ok: true, state: serializeRoom(room) });
  });

  socket.on('player:join_room', ({ pin, profile, isGuest } = {}, cb = () => {}) => {
    const cleanPin = String(pin || '').trim();
    const room = rooms.get(cleanPin);
    if (!room) {
      return cb({
        ok: false,
        error: `Không tìm thấy phòng mã PIN ${cleanPin}. Hãy kiểm tra lại mã PIN hoặc tạo phòng mới!`,
      });
    }
    if (isGuest && !room.settings.allowGuests) {
      return cb({
        ok: false,
        error: 'Phòng đấu này hiện đã tắt chế độ Tài khoản Khách. Vui lòng dùng Đăng nhập nhanh!',
      });
    }
    if (room.players.size >= room.settings.maxPlayers) {
      return cb({ ok: false, error: 'Phòng đấu đã đủ số lượng thí sinh tối đa!' });
    }

    const name = String(profile?.name || 'VivuGamer').trim().slice(0, 32) || 'VivuGamer';
    const playerId = `p-${socket.id}`;
    const color = COLORS[room.players.size % COLORS.length];

    const rawAvatar = typeof profile?.avatarUrl === 'string' && /^https?:\/\//i.test(profile.avatarUrl)
      ? profile.avatarUrl.slice(0, 500)
      : null;

    const playerObj = {
      id: playerId,
      socketId: socket.id,
      name,
      email: profile?.email || '',
      phone: profile?.phone || '',
      initials: getInitials(name),
      color,
      avatarId: profile?.avatarId || 'av1',
      avatarUrl: rawAvatar,
      googleVerified: Boolean(profile?.googleVerified),
      isBot: false,
      isGuest: Boolean(isGuest),
      connected: true,
      alive: true,
      banned: false,
      status: 'playing',
      progress: 0,
      roundTime: null,
      totalTime: 0,
      roundsCleared: 0,
      skill: 1,
    };

    room.players.set(playerId, playerObj);
    socket.join(`room:${cleanPin}`);
    socket.data.playerPin = cleanPin;
    socket.data.playerId = playerId;

    const state = serializeRoom(room);
    cb({ ok: true, playerId, state });
    broadcastRoom(room);
  });

  // Seamless auto-rejoin when a player's mobile/Wi-Fi reconnects mid-match
  socket.on('player:rejoin', ({ pin, playerId } = {}, cb = () => {}) => {
    const room = rooms.get(String(pin || '').trim());
    if (!room) return cb({ ok: false });
    const existing = room.players.get(playerId);
    if (!existing || existing.banned) return cb({ ok: false });
    existing.socketId = socket.id;
    existing.connected = true;
    socket.join(`room:${room.pin}`);
    socket.data.playerPin = room.pin;
    socket.data.playerId = playerId;
    const state = serializeRoom(room);
    cb({ ok: true, state });
    broadcastRoom(room);
  });

  socket.on('player:leave_room', ({ pin, playerId } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    socket.leave(`room:${room.pin}`);
    if (playerId && room.players.has(playerId)) {
      if (room.roundPhase === 'idle') {
        room.players.delete(playerId);
      } else {
        const p = room.players.get(playerId);
        p.connected = false;
      }
      broadcastRoom(room);
    }
  });

  socket.on('host:start_round', ({ pin, roundIndex } = {}, cb = () => {}) => {
    const room = rooms.get(String(pin));
    if (!room) return cb({ ok: false, error: 'Phòng không tồn tại.' });

    if (room.roundPhase === 'paused' && roundIndex === undefined) {
      room.roundPhase = 'running';
      room.roundStartedAt = Date.now();
      startRoomTicker(room);
      broadcastRoom(room);
      return cb({ ok: true });
    }

    const targetIdx = typeof roundIndex === 'number' ? roundIndex : room.roundIndex;
    room.roundIndex = Math.max(0, Math.min(ROUNDS_META.length - 1, targetIdx));
    room.timeLeft = room.settings.roundDuration;
    room.roundPhase = 'running';
    room.tournamentFinished = false;
    room.roundStartedAt = Date.now();
    room.pausedElapsed = 0;

    for (const p of room.players.values()) {
      if (p.banned) {
        p.alive = false;
        p.status = 'eliminated';
      } else {
        if (room.roundIndex === 0) p.alive = true;
        if (p.alive) {
          p.status = 'playing';
          p.progress = 0;
          p.roundTime = null;
        }
      }
    }

    startRoomTicker(room);
    const state = serializeRoom(room);
    io.to(`room:${room.pin}`).emit('room:round_started', { roundIndex: room.roundIndex, state });
    broadcastRoom(room);
    cb({ ok: true, state });
  });

  socket.on('host:toggle_pause', ({ pin } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    if (room.roundPhase === 'running') {
      room.pausedElapsed += Date.now() - (room.roundStartedAt || Date.now());
      room.roundStartedAt = null;
      room.roundPhase = 'paused';
      stopRoomTicker(room);
    } else if (room.roundPhase === 'paused') {
      room.roundPhase = 'running';
      room.roundStartedAt = Date.now();
      startRoomTicker(room);
    }
    broadcastRoom(room);
  });

  socket.on('host:add_time', ({ pin, seconds = 30 } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    room.timeLeft += Number(seconds) || 30;
    broadcastRoom(room);
  });

  socket.on('host:stop_round', ({ pin } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    room.roundPhase = 'ended';
    stopRoomTicker(room);
    const state = serializeRoom(room);
    io.to(`room:${room.pin}`).emit('room:round_ended', { roundIndex: room.roundIndex, state });
    broadcastRoom(room);
  });

  socket.on('host:next_round', ({ pin } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    stopRoomTicker(room);

    const allPlayers = Array.from(room.players.values());
    const quota = getRoundQuota(room.roundIndex, allPlayers.length);

    const rankedAlive = allPlayers
      .filter((p) => p.alive && !p.banned)
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return -1;
        if (b.status === 'done' && a.status !== 'done') return 1;
        if (a.status === 'done' && b.status === 'done') return (a.roundTime ?? 999) - (b.roundTime ?? 999);
        return b.progress - a.progress;
      });

    const survivorIds = new Set(rankedAlive.slice(0, quota).map((p) => p.id));

    if (room.roundIndex >= ROUNDS_META.length - 1) {
      room.roundPhase = 'ended';
      room.tournamentFinished = true;
      const state = serializeRoom(room);
      io.to(`room:${room.pin}`).emit('room:tournament_finished', { state });
      broadcastRoom(room);
      return;
    }

    // Apply elimination cut & launch next round
    for (const p of allPlayers) {
      const survives = survivorIds.has(p.id) && !p.banned;
      p.alive = survives;
      p.status = survives ? 'playing' : 'eliminated';
      p.progress = 0;
      p.roundTime = null;
    }

    room.roundIndex += 1;
    room.timeLeft = room.settings.roundDuration;
    room.roundPhase = 'running';
    room.roundStartedAt = Date.now();
    room.pausedElapsed = 0;
    startRoomTicker(room);

    const state = serializeRoom(room);
    io.to(`room:${room.pin}`).emit('room:round_started', { roundIndex: room.roundIndex, state });
    broadcastRoom(room);
  });

  socket.on('host:reset_room', ({ pin } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    stopRoomTicker(room);
    room.roundIndex = 0;
    room.roundPhase = 'idle';
    room.timeLeft = room.settings.roundDuration;
    room.tournamentFinished = false;
    room.jigsawImageIndex = Math.floor(Math.random() * JIGSAW_PHOTOS.length);
    room.pausedElapsed = 0;
    room.roundStartedAt = null;
    for (const p of room.players.values()) {
      if (!p.banned) {
        p.alive = true;
        p.status = 'playing';
        p.progress = 0;
        p.roundTime = null;
        p.totalTime = 0;
        p.roundsCleared = 0;
      }
    }
    const state = serializeRoom(room);
    io.to(`room:${room.pin}`).emit('room:reset', { state });
    broadcastRoom(room);
  });

  socket.on('host:ban_toggle', ({ pin, playerId } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    const p = room.players.get(playerId);
    if (!p) return;
    p.banned = !p.banned;
    p.alive = !p.banned;
    p.status = p.banned ? 'eliminated' : 'playing';
    if (p.banned && p.socketId) {
      io.to(p.socketId).emit('player:banned', {
        reason: 'Bạn đã bị Host mời ra khỏi phòng Đấu Trường Happy Vivu.',
      });
    }
    broadcastRoom(room);
  });

  socket.on('host:toggle_guests', ({ pin } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    room.settings.allowGuests = !room.settings.allowGuests;
    broadcastRoom(room);
  });

  socket.on('host:close_room', ({ pin } = {}) => {
    const room = rooms.get(String(pin));
    if (!room) return;
    if (socket.data?.hostPin === room.pin) {
      socket.data.hostPin = null;
    }
    closeAndDestroyRoom(room, 'Host đã đóng hoặc hủy phòng thi đấu này.');
  });

  socket.on('player:progress', ({ pin, playerId, progress } = {}) => {
    const room = rooms.get(String(pin));
    if (!room || room.roundPhase !== 'running') return;
    const p = room.players.get(playerId);
    if (!p || !p.alive || p.banned || p.status === 'done') return;
    const cleanPct = Math.max(0, Math.min(99, Math.round(Number(progress) || 0)));
    if (cleanPct !== p.progress) {
      p.progress = cleanPct;
      scheduleBroadcastRoom(room, 250);
    }
  });

  socket.on('player:complete', ({ pin, playerId } = {}, cb = () => {}) => {
    const room = rooms.get(String(pin));
    if (!room) return cb({ ok: false });
    const p = room.players.get(playerId);
    if (!p || !p.alive || p.banned) return cb({ ok: false });

    if (p.status !== 'done') {
      const elapsed = getElapsedSeconds(room);
      const alreadyDone = Array.from(room.players.values()).filter(
        (x) => x.alive && !x.banned && x.status === 'done'
      ).length;
      const quota = getRoundQuota(room.roundIndex, room.players.size);

      p.progress = 100;
      p.status = 'done';
      p.roundTime = elapsed;
      p.totalTime += elapsed;
      p.roundsCleared = Math.max(p.roundsCleared, room.roundIndex + 1);

      const rank = alreadyDone + 1;
      const safe = rank <= quota;
      broadcastRoom(room);
      return cb({ ok: true, rank, roundTime: elapsed, safe });
    }

    const doneList = Array.from(room.players.values())
      .filter((x) => x.alive && x.status === 'done')
      .sort((a, b) => (a.roundTime ?? 999) - (b.roundTime ?? 999));
    const rank = Math.max(1, doneList.findIndex((x) => x.id === p.id) + 1);
    cb({ ok: true, rank, roundTime: p.roundTime, safe: true });
  });

  socket.on('disconnect', () => {
    const { playerPin, playerId, hostPin } = socket.data || {};

    // If the active Host disconnects unexpectedly, cancel the room after a brief 5s reconnect grace window
    if (hostPin) {
      const hostRoom = rooms.get(hostPin);
      if (hostRoom && hostRoom.hostSocketId === socket.id) {
        if (hostRoom.hostDisconnectTimer) clearTimeout(hostRoom.hostDisconnectTimer);
        hostRoom.hostDisconnectTimer = setTimeout(() => {
          const current = rooms.get(hostPin);
          if (current && current.hostSocketId === socket.id) {
            closeAndDestroyRoom(current, 'Host đã đóng hoặc hủy phòng thi đấu này.');
          }
        }, 5000);
      }
    }

    if (playerPin && playerId) {
      const room = rooms.get(playerPin);
      if (room && room.players.has(playerId)) {
        if (room.roundPhase === 'idle') {
          room.players.delete(playerId);
        } else {
          room.players.get(playerId).connected = false;
        }
        broadcastRoom(room);
      }
    }
  });
});

// Public Privacy Policy & Terms of Service pages (required for Google OAuth Production publishing)
app.get('/privacy', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Chính sách bảo mật — Đấu Trường Happy Vivu</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#081329;color:#f8fafc;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.65}
    h1,h2{color:#ff8a3d} a{color:#38bdf8}
    .card{background:#0f2144;border:1px solid rgba(255,138,61,.3);border-radius:16px;padding:28px}
  </style>
</head>
<body>
  <div class="card">
    <h1>Chính Sách Bảo Mật — Đấu Trường Happy Vivu</h1>
    <p>Cập nhật lần cuối: 2026</p>
    <h2>1. Dữ liệu chúng tôi thu thập khi đăng nhập Google</h2>
    <p>Khi bạn sử dụng nút <strong>Đăng nhập bằng tài khoản Google</strong> trên Đấu Trường Happy Vivu, ứng dụng chỉ yêu cầu quyền thông tin hồ sơ cơ bản (<code>openid</code>, <code>email</code>, <code>profile</code>) bao gồm: Tên hiển thị, Địa chỉ email và Ảnh đại diện (avatar).</p>
    <h2>2. Mục đích sử dụng</h2>
    <p>Thông tin chỉ được dùng để hiển thị danh tính thí sinh trong phòng thi đấu, bảng xếp hạng trực tiếp và liên hệ trao thưởng giải đấu. Chúng tôi không bán, chia sẻ hay lưu trữ dữ liệu cho bên thứ ba.</p>
    <h2>3. Xóa dữ liệu & Liên hệ</h2>
    <p>Bạn có thể đăng xuất bất kỳ lúc nào ngay trên màn hình chính. Mọi yêu cầu hỗ trợ xin liên hệ quản trị viên tại <a href="mailto:hieutrinh10012001@gmail.com">hieutrinh10012001@gmail.com</a>.</p>
    <p><a href="/">← Quay lại Đấu Trường Happy Vivu</a></p>
  </div>
</body>
</html>`);
});

app.get('/terms', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Điều khoản sử dụng — Đấu Trường Happy Vivu</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#081329;color:#f8fafc;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.65}
    h1,h2{color:#ff8a3d} a{color:#38bdf8}
    .card{background:#0f2144;border:1px solid rgba(255,138,61,.3);border-radius:16px;padding:28px}
  </style>
</head>
<body>
  <div class="card">
    <h1>Điều Khoản Sử Dụng — Đấu Trường Happy Vivu</h1>
    <p>Người chơi tham gia Đấu Trường Happy Vivu cam kết thi đấu trung thực, không sử dụng công cụ gian lận và tuân thủ quyết định điều phối của Host phòng đấu.</p>
    <p><a href="/">← Quay lại Đấu Trường Happy Vivu</a></p>
  </div>
</body>
</html>`);
});

// Serve built production website (dist/) with optimal browser caching headers
if (fs.existsSync(DIST_DIR)) {
  app.use(
    '/assets',
    express.static(path.join(DIST_DIR, 'assets'), {
      maxAge: '1y',
      immutable: true,
    })
  );
  app.use(
    express.static(DIST_DIR, {
      maxAge: '1h',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    })
  );
  app.get('/{*splat}', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile('index.html', { root: DIST_DIR });
  });
} else {
  app.get('/', (_req, res) => {
    res.send('Đấu Trường Happy Vivu WebSocket Server is running. Run "npm run build" to serve the web app.');
  });
}

// 24/7 Resilience: never crash the entire arena on an unexpected transient error
process.on('uncaughtException', (err) => {
  console.error('[24/7 Guard] Uncaught exception:', err?.message || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[24/7 Guard] Unhandled promise rejection:', reason);
});

// Graceful shutdown for zero-downtime Render redeploys
const gracefulShutdown = (signal) => {
  console.log(`\n[Shutdown] Received ${signal}, closing rooms and server gracefully...`);
  for (const room of rooms.values()) {
    stopRoomTicker(room);
    if (room.broadcastTimer) clearTimeout(room.broadcastTimer);
  }
  io.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Đấu Trường Happy Vivu Online Server (24/7 Ready) listening on http://localhost:${PORT}`);
  console.log(`🌐 Configured Public Website Domain: ${PUBLIC_URL}\n`);
});
