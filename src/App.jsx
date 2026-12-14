import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ROUNDS_CONFIG,
  DEFAULT_GAME_SETTINGS,
  generateBotRoster,
  generatePin,
  PRESET_AVATARS,
  getRoundQuota,
} from './data/arenaConfig';
import { sound } from './utils/sound';
import { getSocket, emitAck } from './services/socketClient';
import HomeScreen from './components/HomeScreen';
import LobbyScreen from './components/LobbyScreen';
import ArenaGameView from './components/ArenaGameView';
import RoundResultView from './components/RoundResultView';
import FinalPodiumView from './components/FinalPodiumView';
import HostCommandCenter from './components/HostCommandCenter';
import CustomRoomModal from './components/CustomRoomModal';
import GuideModal from './components/GuideModal';
import AudioDock from './components/AudioDock';

const DEFAULT_SETTINGS = { ...DEFAULT_GAME_SETTINGS };

function getInitialPinFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const p = params.get('pin');
    if (p && /^\d{6}$/.test(p)) return p;
  } catch {
    // ignore
  }
  return '';
}

function loadSavedGoogleUser() {
  try {
    const raw = localStorage.getItem('hv_google_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.googleVerified && parsed.email) return parsed;
  } catch {
    // ignore
  }
  return null;
}

function loadSavedPhone() {
  try {
    return localStorage.getItem('hv_player_phone') || '';
  } catch {
    return '';
  }
}

function detectAdminRoute() {
  try {
    return /^\/(admin|host)(\/|$)/i.test(window.location.pathname);
  } catch {
    return false;
  }
}

export default function App() {
  const [isAdminPage] = useState(() => detectAdminRoute());
  const [view, setView] = useState('home'); // 'home' | 'lobby' | 'playing' | 'round_result' | 'final_podium' | 'host'
  const [initialUrlPin] = useState(() => getInitialPinFromUrl());
  const [roomPin, setRoomPin] = useState(() => getInitialPinFromUrl());
  const [roomSettings, setRoomSettings] = useState(DEFAULT_SETTINGS);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customModalMode, setCustomModalMode] = useState('create'); // 'create' | 'save'
  const [showGuide, setShowGuide] = useState(false);

  // Google Auth State
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
  const [googleUser, setGoogleUser] = useState(() => loadSavedGoogleUser());

  // WebSocket Online State
  const [serverOnline, setServerOnline] = useState(false);
  const [isOnlineSession, setIsOnlineSession] = useState(false);
  const [onlineError, setOnlineError] = useState('');
  const [roomClosedModal, setRoomClosedModal] = useState(null); // { title, message }
  const [myPlayerId, setMyPlayerId] = useState('me');
  const [serverSnapshot, setServerSnapshot] = useState(null);

  // Audio & Theme state
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [lightMode, setLightMode] = useState(() => {
    try {
      return localStorage.getItem('hv_theme') === 'light';
    } catch {
      return false;
    }
  });

  // Player Profile
  const [playerProfile, setPlayerProfile] = useState(() => {
    const savedG = loadSavedGoogleUser();
    return {
      name: savedG?.name || '',
      email: savedG?.email || '',
      phone: loadSavedPhone(),
      avatarId: 'av1',
      avatarImg: savedG?.picture || null,
      googleVerified: Boolean(savedG?.googleVerified),
    };
  });

  // Load runtime server config (including GOOGLE_CLIENT_ID set in Render Env Vars)
  useEffect(() => {
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg?.googleClientId) setGoogleClientId(cfg.googleClientId);
      })
      .catch(() => {});
  }, []);

  const handleGoogleLoginSuccess = useCallback((user) => {
    setGoogleUser(user);
    try {
      localStorage.setItem('hv_google_user', JSON.stringify(user));
    } catch {
      // ignore
    }
    setPlayerProfile((p) => ({
      ...p,
      name: user.name,
      email: user.email,
      avatarImg: user.picture || p.avatarImg,
      googleVerified: true,
    }));
  }, []);

  const handleGoogleSignOut = useCallback(() => {
    setGoogleUser(null);
    try {
      localStorage.removeItem('hv_google_user');
    } catch {
      // ignore
    }
    setPlayerProfile((p) => ({
      ...p,
      name: '',
      email: '',
      avatarImg: null,
      googleVerified: false,
    }));
  }, []);

  // Match State (local offline fallback + synced from server when online)
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundPhase, setRoundPhase] = useState('idle'); // 'idle' | 'running' | 'paused' | 'ended'
  const [timeLeft, setTimeLeft] = useState(DEFAULT_SETTINGS.roundDuration);
  const [participants, setParticipants] = useState([]);
  const [myProgress, setMyProgress] = useState(0);
  const [myRoundTime, setMyRoundTime] = useState(0);
  const [myRank, setMyRank] = useState(1);
  const [myEliminated, setMyEliminated] = useState(false);

  const roundStartRef = useRef(Date.now());
  const viewRef = useRef(view);
  const myPlayerIdRef = useRef(myPlayerId);
  const roomPinRef = useRef(roomPin);
  const isOnlineSessionRef = useRef(isOnlineSession);
  viewRef.current = view;
  myPlayerIdRef.current = myPlayerId;
  roomPinRef.current = roomPin;
  isOnlineSessionRef.current = isOnlineSession;

  // Apply authoritative room state received from WebSocket server
  const applyServerState = useCallback((state) => {
    if (!state) return;
    setServerSnapshot(state);
    setRoomPin(state.pin);
    setRoomSettings(state.settings);
    setRoundIndex(state.roundIndex);
    setRoundPhase(state.roundPhase);
    setTimeLeft(state.timeLeft);
    setParticipants(state.participants || []);
  }, []);

  // Connect WebSocket listeners
  useEffect(() => {
    const sock = getSocket();

    const onConnect = () => {
      setServerOnline(true);
      // Automatically recover active Host or Player room session after any Wi-Fi/4G blip
      if (isOnlineSessionRef.current && roomPinRef.current) {
        if (viewRef.current === 'host') {
          sock.emit('host:attach', { pin: roomPinRef.current }, (res) => {
            if (res?.ok && res.state) applyServerState(res.state);
          });
        } else if (myPlayerIdRef.current && myPlayerIdRef.current !== 'me') {
          sock.emit(
            'player:rejoin',
            { pin: roomPinRef.current, playerId: myPlayerIdRef.current },
            (res) => {
              if (res?.ok && res.state) applyServerState(res.state);
            }
          );
        }
      }
    };
    const onDisconnect = () => setServerOnline(false);

    const onRoomState = (state) => {
      applyServerState(state);
    };

    const onRoundStarted = ({ roundIndex: idx, state }) => {
      applyServerState(state);
      setMyProgress(0);
      setMyEliminated(false);
      roundStartRef.current = Date.now();
      // Auto-transition waiting/result players into the active round!
      if (viewRef.current === 'lobby' || viewRef.current === 'round_result') {
        const me = (state.participants || []).find((p) => p.id === myPlayerIdRef.current);
        if (!me || me.alive) {
          sound.click();
          setView('playing');
        } else {
          setMyEliminated(true);
          setView('round_result');
        }
      }
    };

    const onRoundEnded = ({ state }) => {
      applyServerState(state);
      if (viewRef.current === 'playing') {
        const me = (state.participants || []).find((p) => p.id === myPlayerIdRef.current);
        if (me && me.status !== 'done') {
          sound.error();
          setMyEliminated(true);
          setView('round_result');
        }
      }
    };

    const onTournamentFinished = ({ state }) => {
      applyServerState(state);
      if (viewRef.current !== 'host') {
        sound.victoryFanfare();
        setView('final_podium');
      }
    };

    const onRoomReset = ({ state }) => {
      applyServerState(state);
      setMyProgress(0);
      setMyEliminated(false);
      if (viewRef.current !== 'host') {
        setView('lobby');
      }
    };

    const onRoomClosed = ({ title, message } = {}) => {
      // Only show the modal to players (or non-closing tabs) who are currently inside a room
      if (viewRef.current !== 'home' && viewRef.current !== 'host') {
        sound.error();
        setIsOnlineSession(false);
        setRoundPhase('idle');
        setRoomClosedModal({
          title: title || 'Bạn đã rời khỏi phòng đấu',
          message: message || 'Host đã đóng hoặc hủy phòng thi đấu này.',
        });
      }
    };

    const onBanned = ({ reason } = {}) => {
      sound.error();
      setIsOnlineSession(false);
      setRoundPhase('idle');
      setRoomClosedModal({
        title: 'Bạn đã rời khỏi phòng đấu',
        message: reason || 'Bạn đã bị Host mời ra khỏi phòng thi đấu này.',
      });
    };

    sock.on('connect', onConnect);
    sock.on('disconnect', onDisconnect);
    sock.on('room:state', onRoomState);
    sock.on('room:round_started', onRoundStarted);
    sock.on('room:round_ended', onRoundEnded);
    sock.on('room:tournament_finished', onTournamentFinished);
    sock.on('room:reset', onRoomReset);
    sock.on('room:closed', onRoomClosed);
    sock.on('player:banned', onBanned);

    if (sock.connected) setServerOnline(true);

    return () => {
      sock.off('connect', onConnect);
      sock.off('disconnect', onDisconnect);
      sock.off('room:state', onRoomState);
      sock.off('room:round_started', onRoundStarted);
      sock.off('room:round_ended', onRoundEnded);
      sock.off('room:tournament_finished', onTournamentFinished);
      sock.off('room:reset', onRoomReset);
      sock.off('room:closed', onRoomClosed);
      sock.off('player:banned', onBanned);
    };
  }, [applyServerState]);

  const createMeEntry = useCallback((profile) => {
    const av = PRESET_AVATARS.find((a) => a.id === profile.avatarId) || PRESET_AVATARS[0];
    const initials = profile.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    return {
      id: 'me',
      slot: 1,
      name: profile.name.trim() || 'VivuGamer',
      initials: initials || 'HV',
      color: av.bg,
      isBot: false,
      alive: true,
      banned: false,
      status: 'playing',
      progress: 0,
      roundTime: null,
      totalTime: 0,
      roundsCleared: 0,
      skill: 1,
    };
  }, []);

  const initOfflineParticipants = useCallback(
    (settings = roomSettings) => {
      const me = createMeEntry(playerProfile);
      const bots = generateBotRoster(settings.botCount);
      setMyPlayerId('me');
      setParticipants([me, ...bots]);
    },
    [createMeEntry, playerProfile, roomSettings]
  );

  // Sync audio engine & unlock puzzle BGM cleanly on first user interaction
  useEffect(() => {
    sound.setMuted(muted);
    sound.setVolume(volume);
  }, [muted, volume]);

  useEffect(() => {
    sound.setMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  // Dynamic background music: Menu BGM + unique melody per round + Victory track
  const activeMusicTrack = useMemo(() => {
    if (view === 'playing') {
      return ROUNDS_CONFIG[roundIndex]?.musicTrack || 'round1';
    }
    if (view === 'round_result' || view === 'final_podium') {
      return 'victory';
    }
    return 'menu';
  }, [view, roundIndex]);

  useEffect(() => {
    sound.setMusicTrack(activeMusicTrack);
  }, [activeMusicTrack]);

  useEffect(() => {
    const unlock = () => sound.unlockFromGesture();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Automatically cancel room immediately if Host closes tab or navigates away
  useEffect(() => {
    if (!isAdminPage || !isOnlineSession || !roomPin || view === 'home') return;

    const notifyHostLeaving = () => {
      try {
        navigator.sendBeacon('/api/host-leave', JSON.stringify({ pin: roomPin }));
      } catch {
        // fallback handled by socket disconnect timer on server
      }
    };

    window.addEventListener('pagehide', notifyHostLeaving);
    window.addEventListener('beforeunload', notifyHostLeaving);
    return () => {
      window.removeEventListener('pagehide', notifyHostLeaving);
      window.removeEventListener('beforeunload', notifyHostLeaving);
    };
  }, [isAdminPage, isOnlineSession, roomPin, view]);

  // Sync Light/Dark Theme attribute on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = lightMode ? 'light' : 'dark';
    try {
      localStorage.setItem('hv_theme', lightMode ? 'light' : 'dark');
    } catch {
      // ignore
    }
  }, [lightMode]);

  // Compute round quota scaled sensibly to room size
  const currentQuota = useMemo(() => {
    if (isOnlineSession && serverSnapshot?.stats?.quota) {
      return serverSnapshot.stats.quota;
    }
    return getRoundQuota(roundIndex, participants.length);
  }, [isOnlineSession, serverSnapshot, roundIndex, participants.length]);

  // Start a specific round (Online via WebSocket OR Offline local)
  const launchRound = useCallback(
    async (idx, targetView = 'playing', freshRoster = false) => {
      if (isOnlineSession && serverOnline) {
        await emitAck('host:start_round', { pin: roomPin, roundIndex: idx });
        setMyProgress(0);
        setMyEliminated(false);
        roundStartRef.current = Date.now();
        if (targetView) setView(targetView);
        return;
      }

      setRoundIndex(idx);
      setTimeLeft(roomSettings.roundDuration);
      setRoundPhase('running');
      setMyProgress(0);
      setMyEliminated(false);
      roundStartRef.current = Date.now();

      setParticipants((prev) => {
        const base =
          freshRoster || prev.length === 0
            ? [createMeEntry(playerProfile), ...generateBotRoster(roomSettings.botCount)]
            : prev;

        return base.map((p) => {
          if (p.banned) return { ...p, alive: false, status: 'eliminated' };
          if (!p.isBot) {
            return { ...p, alive: true, status: 'playing', progress: 0, roundTime: null };
          }
          const stayAlive = idx === 0 || freshRoster ? true : p.alive;
          return {
            ...p,
            alive: stayAlive,
            status: stayAlive ? 'playing' : 'eliminated',
            progress: 0,
            roundTime: null,
          };
        });
      });

      if (targetView) setView(targetView);
    },
    [isOnlineSession, serverOnline, roomPin, roomSettings, createMeEntry, playerProfile]
  );

  // Offline-only countdown & bot simulation (Online mode uses authoritative server timer!)
  useEffect(() => {
    if (isOnlineSession && serverOnline) return;
    if (roundPhase !== 'running') return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRoundPhase('ended');
          return 0;
        }
        return prev - 1;
      });

      const elapsed = (Date.now() - roundStartRef.current) / 1000;

      setParticipants((prev) => {
        let doneCount = prev.filter((p) => p.alive && p.status === 'done').length;
        const maxBotDone = Math.max(1, currentQuota - 1);

        return prev.map((p) => {
          if (!p.isBot || !p.alive || p.banned || p.status === 'done') return p;
          const baseStep = (1.15 + Math.random() * 1.9) * p.skill;
          const rawNext = Math.round(p.progress + baseStep);

          if (rawNext >= 100) {
            if (doneCount >= maxBotDone) {
              return { ...p, progress: 98 };
            }
            doneCount += 1;
            const rt = Math.max(12, elapsed + Math.random() * 0.85);
            return {
              ...p,
              progress: 100,
              status: 'done',
              roundTime: rt,
              totalTime: p.totalTime + rt,
              roundsCleared: p.roundsCleared + 1,
            };
          }
          return { ...p, progress: rawNext };
        });
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOnlineSession, serverOnline, roundPhase, currentQuota]);

  // Handle offline time expiration
  useEffect(() => {
    if (isOnlineSession && serverOnline) return;
    if (roundPhase === 'ended' && view === 'playing') {
      const me = participants.find((p) => p.id === myPlayerId);
      if (me && me.status !== 'done') {
        sound.error();
        setMyEliminated(true);
        setView('round_result');
      }
    }
  }, [isOnlineSession, serverOnline, roundPhase, view, participants, myPlayerId]);

  // Update my progress (broadcast to server in Online mode!)
  const handleMyProgress = useCallback(
    (pct) => {
      setMyProgress(pct);
      if (isOnlineSession && serverOnline) {
        getSocket().emit('player:progress', { pin: roomPin, playerId: myPlayerId, progress: pct });
        return;
      }
      setParticipants((prev) =>
        prev.map((p) => (p.id === myPlayerId && p.status !== 'done' ? { ...p, progress: pct } : p))
      );
    },
    [isOnlineSession, serverOnline, roomPin, myPlayerId]
  );

  // Handle my round completion
  const handleMyComplete = useCallback(async () => {
    if (isOnlineSession && serverOnline) {
      const res = await emitAck('player:complete', { pin: roomPin, playerId: myPlayerId });
      setMyProgress(100);
      if (res?.ok) {
        setMyRank(res.rank || 1);
        setMyRoundTime(res.roundTime || 1);
        setMyEliminated(res.safe === false);
      } else {
        setMyRoundTime(Math.max(1.2, (Date.now() - roundStartRef.current) / 1000));
      }
      setView('round_result');
      return;
    }

    const elapsed = Math.max(1.5, (Date.now() - roundStartRef.current) / 1000);
    setMyProgress(100);
    setMyRoundTime(elapsed);

    setParticipants((prev) => {
      const alreadyDone = prev.filter((p) => p.isBot && p.alive && p.status === 'done').length;
      setMyRank(alreadyDone + 1);

      return prev.map((p) => {
        if (p.id !== myPlayerId) return p;
        return {
          ...p,
          progress: 100,
          status: 'done',
          roundTime: elapsed,
          totalTime: p.totalTime + elapsed,
          roundsCleared: Math.max(p.roundsCleared, roundIndex + 1),
        };
      });
    });

    setView('round_result');
  }, [isOnlineSession, serverOnline, roomPin, myPlayerId, roundIndex]);

  // Next Round
  const handleNextRound = useCallback(() => {
    if (isOnlineSession && serverOnline) {
      getSocket().emit('host:next_round', { pin: roomPin });
      return;
    }

    const nextIdx = roundIndex + 1;
    if (nextIdx >= ROUNDS_CONFIG.length) {
      sound.victoryFanfare();
      setRoundPhase('ended');
      setView('final_podium');
      return;
    }

    setParticipants((prev) => {
      const rankedAlive = prev
        .filter((p) => p.alive && !p.banned)
        .sort((a, b) => {
          if (a.status === 'done' && b.status !== 'done') return -1;
          if (b.status === 'done' && a.status !== 'done') return 1;
          if (a.status === 'done' && b.status === 'done') return (a.roundTime || 999) - (b.roundTime || 999);
          return b.progress - a.progress;
        });

      const survivorIds = new Set(rankedAlive.slice(0, currentQuota).map((p) => p.id));
      survivorIds.add(myPlayerId);

      return prev.map((p) => {
        const survives = survivorIds.has(p.id) && !p.banned;
        const carryTime =
          p.isBot && survives && p.status !== 'done'
            ? p.totalTime + 145 + Math.random() * 55
            : p.totalTime;
        const carryRounds = p.isBot && survives ? Math.max(p.roundsCleared, roundIndex + 1) : p.roundsCleared;

        return {
          ...p,
          alive: survives,
          status: survives ? 'playing' : 'eliminated',
          progress: 0,
          roundTime: null,
          totalTime: carryTime,
          roundsCleared: carryRounds,
        };
      });
    });

    setRoundIndex(nextIdx);
    setTimeLeft(roomSettings.roundDuration);
    setRoundPhase('running');
    setMyProgress(0);
    setMyEliminated(false);
    roundStartRef.current = Date.now();
    setView('playing');
  }, [isOnlineSession, serverOnline, roomPin, roundIndex, currentQuota, myPlayerId, roomSettings.roundDuration]);

  // Computed Stats & Leaderboards
  const stats = useMemo(() => {
    if (isOnlineSession && serverSnapshot?.stats) return serverSnapshot.stats;
    const total = participants.length;
    const alive = participants.filter((p) => p.alive && !p.banned).length;
    const done = participants.filter((p) => p.alive && !p.banned && p.status === 'done').length;
    const solving = Math.max(0, alive - done);
    const eliminated = Math.max(0, total - alive);
    return { total, alive, done, solving, eliminated, quota: currentQuota };
  }, [isOnlineSession, serverSnapshot, participants, currentQuota]);

  const top15 = useMemo(() => {
    if (isOnlineSession && serverSnapshot?.top15) return serverSnapshot.top15;
    return [...participants]
      .filter((p) => p.alive && !p.banned)
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return -1;
        if (b.status === 'done' && a.status !== 'done') return 1;
        if (a.status === 'done' && b.status === 'done') {
          return (a.roundTime ?? 999) - (b.roundTime ?? 999);
        }
        return b.progress - a.progress;
      })
      .slice(0, 15);
  }, [isOnlineSession, serverSnapshot, participants]);

  const finalTop10 = useMemo(() => {
    if (isOnlineSession && serverSnapshot?.finalTop10) return serverSnapshot.finalTop10;
    return [...participants]
      .filter((p) => !p.banned)
      .map((p) => ({
        ...p,
        roundsCleared: p.roundsCleared || (p.alive ? ROUNDS_CONFIG.length : 1),
        totalTime: p.totalTime > 0 ? p.totalTime : 520 + Math.random() * 240,
      }))
      .sort((a, b) => {
        if (b.roundsCleared !== a.roundsCleared) return b.roundsCleared - a.roundsCleared;
        return a.totalTime - b.totalTime;
      })
      .slice(0, 10);
  }, [isOnlineSession, serverSnapshot, participants]);

  // Join Room Handler
  const handleJoinRoom = async (pin, isGuest = false) => {
    setOnlineError('');
    const activeProfile = !isGuest && googleUser?.googleVerified
      ? {
          name: googleUser.name,
          email: googleUser.email,
          phone: playerProfile.phone,
          avatarId: playerProfile.avatarId,
          avatarUrl: googleUser.picture || null,
          googleVerified: true,
        }
      : {
          name: playerProfile.name,
          email: playerProfile.email,
          phone: playerProfile.phone,
          avatarId: playerProfile.avatarId,
          avatarUrl: null,
          googleVerified: false,
        };

    if (serverOnline) {
      const res = await emitAck('player:join_room', {
        pin,
        profile: activeProfile,
        isGuest,
      });

      if (res?.ok) {
        setIsOnlineSession(true);
        setMyPlayerId(res.playerId);
        applyServerState(res.state);
        setView(res.state.roundPhase === 'running' ? 'playing' : 'lobby');
        return;
      }

      if (!res?.offline) {
        sound.error();
        setOnlineError(res?.error || 'Không thể tham gia phòng đấu.');
        return;
      }
    }

    // Offline local fallback
    setIsOnlineSession(false);
    setRoomPin(pin);
    initOfflineParticipants(roomSettings);
    setRoundIndex(0);
    setRoundPhase('idle');
    setView('lobby');
  };

  // Host Quick Room
  const handleQuickHost = async () => {
    setOnlineError('');
    if (serverOnline) {
      const res = await emitAck('host:create_room', {
        settings: { ...roomSettings, botCount: 0 }, // Pure real online room by default!
      });
      if (res?.ok) {
        setIsOnlineSession(true);
        applyServerState(res.state);
        setView('host');
        return;
      }
    }

    setIsOnlineSession(false);
    const newPin = generatePin();
    setRoomPin(newPin);
    initOfflineParticipants(roomSettings);
    setRoundIndex(0);
    setTimeLeft(roomSettings.roundDuration);
    setRoundPhase('idle');
    setView('host');
  };

  // Save 6-game options directly on Main Menu (without creating a room yet)
  const handleSaveGameOptions = (nextSettings) => {
    setRoomSettings(nextSettings);
    setShowCustomModal(false);
  };

  // Host Custom Room
  const handleCreateCustomRoom = async (customSettings) => {
    setOnlineError('');
    setRoomSettings(customSettings);
    setShowCustomModal(false);

    if (serverOnline) {
      const res = await emitAck('host:create_room', { settings: customSettings });
      if (res?.ok) {
        setIsOnlineSession(true);
        applyServerState(res.state);
        setView('host');
        return;
      }
    }

    setIsOnlineSession(false);
    const newPin = generatePin();
    setRoomPin(newPin);
    initOfflineParticipants(customSettings);
    setRoundIndex(0);
    setTimeLeft(customSettings.roundDuration);
    setRoundPhase('idle');
    setView('host');
  };

  const handleLeaveRoom = () => {
    if (isOnlineSession && serverOnline) {
      getSocket().emit('player:leave_room', { pin: roomPin, playerId: myPlayerId });
    }
    setIsOnlineSession(false);
    setRoundPhase('idle');
    setView('home');
  };

  const handleBanToggle = (id) => {
    sound.click();
    if (isOnlineSession && serverOnline) {
      getSocket().emit('host:ban_toggle', { pin: roomPin, playerId: id });
      return;
    }
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, banned: !p.banned, alive: p.banned ? true : false } : p))
    );
  };

  const handleToggleGuests = () => {
    sound.click();
    if (isOnlineSession && serverOnline) {
      getSocket().emit('host:toggle_guests', { pin: roomPin });
      return;
    }
    setRoomSettings((s) => ({ ...s, allowGuests: !s.allowGuests }));
  };

  const handleHostTestPlay = async () => {
    if (isOnlineSession && serverOnline) {
      // Ensure host also joins as a player if not yet in roster
      const exists = participants.some((p) => p.id === myPlayerId);
      if (!exists) {
        const res = await emitAck('player:join_room', {
          pin: roomPin,
          profile: {
            name: googleUser?.name || playerProfile.name || 'Host Happy Vivu',
            email: googleUser?.email || playerProfile.email || '',
            phone: playerProfile.phone,
            avatarId: playerProfile.avatarId,
            avatarUrl: googleUser?.picture || null,
            googleVerified: Boolean(googleUser?.googleVerified),
          },
          isGuest: !googleUser?.googleVerified,
        });
        if (res?.ok) {
          setMyPlayerId(res.playerId);
          applyServerState(res.state);
        }
      }
      if (roundPhase !== 'running') {
        await emitAck('host:start_round', { pin: roomPin, roundIndex });
      }
      setView('playing');
      return;
    }
    launchRound(roundIndex, 'playing', false);
  };

  return (
    <>
      <div className="arena-bg-grid" />
      <div className="app-root">
        {view === 'home' && (
          <HomeScreen
            isAdminPage={isAdminPage}
            initialUrlPin={initialUrlPin}
            onlineError={onlineError}
            googleClientId={googleClientId}
            googleUser={googleUser}
            onGoogleLoginSuccess={handleGoogleLoginSuccess}
            onGoogleSignOut={handleGoogleSignOut}
            playerProfile={playerProfile}
            setPlayerProfile={setPlayerProfile}
            roomSettings={roomSettings}
            onJoinRoom={handleJoinRoom}
            onQuickHost={handleQuickHost}
            onOpenCustomHost={() => {
              setCustomModalMode('create');
              setShowCustomModal(true);
            }}
            onOpenGameOptions={() => {
              setCustomModalMode('save');
              setShowCustomModal(true);
            }}
          />
        )}

        {view === 'lobby' && (
          <LobbyScreen
            isAdminPage={isAdminPage}
            roomPin={roomPin}
            roomSettings={roomSettings}
            serverOnline={isOnlineSession && serverOnline}
            myPlayerId={myPlayerId}
            playerProfile={playerProfile}
            participants={participants}
            onLeaveRoom={handleLeaveRoom}
            onStartRound={(idx) => launchRound(idx, 'playing', idx === 0)}
            onOpenHostCenter={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:attach', { pin: roomPin });
              }
              setView('host');
            }}
          />
        )}

        {view === 'playing' && (
          <ArenaGameView
            isAdminPage={isAdminPage}
            roundIndex={roundIndex}
            timeLeft={timeLeft}
            roomSettings={roomSettings}
            jigsawImageIndex={serverSnapshot?.jigsawImageIndex}
            jigsawImageName={serverSnapshot?.jigsawImageName}
            myPlayerId={myPlayerId}
            roundPhase={roundPhase}
            stats={stats}
            top15={top15}
            myProgress={myProgress}
            onMyProgress={handleMyProgress}
            onMyComplete={handleMyComplete}
            onOpenGuide={() => setShowGuide(true)}
            onBackLobby={() => setView('lobby')}
            onOpenHost={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:attach', { pin: roomPin });
              }
              setView('host');
            }}
            onSelectRound={(idx) => launchRound(idx, 'playing', false)}
          />
        )}

        {view === 'round_result' && (
          <RoundResultView
            isAdminPage={isAdminPage}
            serverOnline={isOnlineSession && serverOnline}
            roundIndex={roundIndex}
            myPlayerId={myPlayerId}
            myRank={myRank}
            myRoundTime={myRoundTime}
            eliminated={myEliminated}
            stats={stats}
            top15={top15}
            participants={participants}
            timeLeft={timeLeft}
            onNextRound={handleNextRound}
            onRetryRound={() => launchRound(roundIndex, 'playing', false)}
            onFinishTournament={() => {
              sound.victoryFanfare();
              setRoundPhase('ended');
              setView('final_podium');
            }}
          />
        )}

        {view === 'final_podium' && (
          <FinalPodiumView
            top10={finalTop10}
            myPlayerId={myPlayerId}
            isAdminPage={isAdminPage}
            onPlayAgain={() => launchRound(0, 'playing', true)}
            onBackHome={handleLeaveRoom}
          />
        )}

        {view === 'host' && (
          <HostCommandCenter
            roomPin={roomPin}
            roomSettings={roomSettings}
            serverOnline={isOnlineSession && serverOnline}
            myPlayerId={myPlayerId}
            roundIndex={roundIndex}
            roundPhase={roundPhase}
            timeLeft={timeLeft}
            participants={participants}
            stats={stats}
            top15={top15}
            onStartRound={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:start_round', { pin: roomPin });
              } else if (roundPhase === 'paused') {
                setRoundPhase('running');
              } else {
                launchRound(roundIndex, null, false);
              }
            }}
            onTogglePause={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:toggle_pause', { pin: roomPin });
              } else {
                setRoundPhase((p) => (p === 'running' ? 'paused' : 'running'));
              }
            }}
            onAddTime={(sec) => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:add_time', { pin: roomPin, seconds: sec });
              } else {
                setTimeLeft((t) => t + sec);
              }
            }}
            onStopRound={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:stop_round', { pin: roomPin });
              } else {
                setRoundPhase('ended');
              }
            }}
            onNextRound={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:next_round', { pin: roomPin });
              } else {
                const nextIdx = (roundIndex + 1) % ROUNDS_CONFIG.length;
                launchRound(nextIdx, null, nextIdx === 0);
              }
            }}
            onResetRoom={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:reset_room', { pin: roomPin });
              } else {
                initOfflineParticipants(roomSettings);
                setRoundIndex(0);
                setTimeLeft(roomSettings.roundDuration);
                setRoundPhase('idle');
              }
            }}
            onNewRoom={() => handleQuickHost()}
            onCloseRoom={() => {
              if (isOnlineSession && serverOnline) {
                getSocket().emit('host:close_room', { pin: roomPin });
              }
              setIsOnlineSession(false);
              setRoundPhase('idle');
              setView('home');
            }}
            onTestPlay={handleHostTestPlay}
            onGoPlayerView={async () => {
              if (isOnlineSession && serverOnline && !participants.some((p) => p.id === myPlayerId)) {
                const res = await emitAck('player:join_room', {
                  pin: roomPin,
                  profile: {
                    name: playerProfile.name,
                    email: playerProfile.email,
                    phone: playerProfile.phone,
                    avatarId: playerProfile.avatarId,
                  },
                  isGuest: false,
                });
                if (res?.ok) {
                  setMyPlayerId(res.playerId);
                  applyServerState(res.state);
                }
              }
              setView('lobby');
            }}
            onOpenGuide={() => setShowGuide(true)}
            onBanToggle={handleBanToggle}
            onToggleGuests={handleToggleGuests}
          />
        )}

        {/* Audio, Dynamic BGM & Light/Dark Theme Dock */}
        <AudioDock
          muted={muted}
          volume={volume}
          musicEnabled={musicEnabled}
          trackLabel={sound.getTrackLabel(activeMusicTrack)}
          lightMode={lightMode}
          onToggleMute={() => setMuted((m) => !m)}
          onVolumeChange={(v) => {
            setVolume(v);
            if (v > 0 && muted) setMuted(false);
          }}
          onToggleMusic={() => {
            sound.click();
            setMusicEnabled((on) => {
              const next = !on;
              if (next && muted) setMuted(false);
              return next;
            });
          }}
          onToggleLightMode={() => {
            sound.click();
            setLightMode((l) => !l);
          }}
        />

        {/* Modals */}
        {showCustomModal && (
          <CustomRoomModal
            initialSettings={roomSettings}
            mode={customModalMode}
            onClose={() => setShowCustomModal(false)}
            onCreate={customModalMode === 'save' ? handleSaveGameOptions : handleCreateCustomRoom}
          />
        )}

        {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

        {/* Room Closed / Host Left Notification Modal */}
        {roomClosedModal && (
          <div className="modal-backdrop" role="alertdialog" aria-modal="true">
            <div
              className="glass-panel modal-box"
              style={{
                maxWidth: 420,
                padding: '30px 26px 26px',
                textAlign: 'center',
                border: '1.5px solid #fb7185',
                boxShadow: '0 22px 60px rgba(0, 0, 0, 0.72), 0 0 28px rgba(244, 63, 94, 0.25)',
              }}
            >
              {/* Coral-Red Circle with White Horizontal Bar Icon */}
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #fb7185 0%, #f43f5e 100%)',
                  boxShadow: '0 0 22px rgba(244, 63, 94, 0.5)',
                  margin: '0 auto 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 5,
                    borderRadius: 999,
                    background: '#ffffff',
                  }}
                />
              </div>

              <h2
                style={{
                  fontSize: '1.22rem',
                  fontWeight: 900,
                  color: '#fb7185',
                  marginBottom: 8,
                }}
              >
                {roomClosedModal.title}
              </h2>

              <p
                style={{
                  fontSize: '0.88rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                  marginBottom: 22,
                }}
              >
                {roomClosedModal.message}
              </p>

              <button
                type="button"
                className="btn btn-emerald btn-pill"
                style={{
                  width: '100%',
                  padding: '13px 20px',
                  fontSize: '0.96rem',
                  fontWeight: 800,
                }}
                onClick={() => {
                  sound.click();
                  setRoomClosedModal(null);
                  setIsOnlineSession(false);
                  setRoomPin('');
                  setOnlineError('');
                  try {
                    if (window.location.search) {
                      window.history.replaceState({}, '', window.location.pathname);
                    }
                  } catch {
                    // ignore
                  }
                  setView('home');
                }}
              >
                Quay lại Trang Chủ
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
