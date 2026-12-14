import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Copy,
  Link2,
  Play,
  Pause,
  Square,
  SkipForward,
  RotateCcw,
  Plus,
  QrCode,
  BookOpen,
  History,
  UserCheck,
  ShieldAlert,
  Users,
  Grid3X3,
  Gamepad2,
  Ban,
  Check,
  X,
} from 'lucide-react';
import { ROUNDS_CONFIG, formatClock } from '../data/arenaConfig';
import { sound } from '../utils/sound';

export default function HostCommandCenter({
  roomPin,
  roomSettings,
  serverOnline,
  myPlayerId,
  roundIndex,
  roundPhase, // 'idle' | 'running' | 'paused' | 'ended'
  timeLeft,
  participants,
  stats,
  top15,
  onStartRound,
  onTogglePause,
  onAddTime,
  onStopRound,
  onNextRound,
  onResetRoom,
  onNewRoom,
  onCloseRoom,
  onTestPlay,
  onGoPlayerView,
  onOpenGuide,
  onBanToggle,
  onToggleGuests,
}) {
  const [qrUrl, setQrUrl] = useState('');
  const [activeTab, setActiveTab] = useState('matrix'); // 'matrix' | 'players' | 'security'
  const [hoveredSlot, setHoveredSlot] = useState(null);
  const [copied, setCopied] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [searchPlayer, setSearchPlayer] = useState('');

  const round = ROUNDS_CONFIG[roundIndex] || ROUNDS_CONFIG[0];
  // Always point QR Code & Invite Link to the dedicated Player Page (/) with PIN query
  const joinUrl = `${window.location.origin}/?pin=${roomPin}`;

  useEffect(() => {
    QRCode.toDataURL(joinUrl, {
      width: 180,
      margin: 1,
      color: { dark: '#081329', light: '#ffffff' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [joinUrl]);

  const handleCopy = (kind) => {
    sound.click();
    navigator.clipboard?.writeText(kind === 'pin' ? roomPin : joinUrl).catch(() => {});
    setCopied(kind);
    setTimeout(() => setCopied(''), 1700);
  };

  // Build 100 matrix slots (20x5) matching 100-player room capacity
  const matrixCount = 100;
  const matrixSlots = Array.from({ length: matrixCount }, (_, idx) => {
    const p = participants[idx];
    return {
      slotNum: idx + 1,
      player: p || null,
    };
  });

  const getCellStyle = (player) => {
    if (!player) {
      return { background: 'rgba(20, 38, 72, 0.45)', border: '1px solid rgba(110,155,225,0.12)' };
    }
    if (player.banned) {
      return { background: '#475569', border: '1px solid #64748b' };
    }
    if (!player.alive || player.status === 'eliminated') {
      return { background: 'linear-gradient(135deg, #e11d48, #be123c)', border: '1px solid rgba(251,113,133,0.4)' };
    }
    if (player.status === 'done') {
      return { background: 'linear-gradient(135deg, #10b981, #059669)', border: '1px solid rgba(110,231,183,0.5)' };
    }
    const isHuman = !player.isBot;
    return {
      background: isHuman
        ? 'linear-gradient(135deg, #ff7b24, #ea580c)'
        : `linear-gradient(135deg, ${player.color}, #0e2954)`,
      border: isHuman ? '1.5px solid #fde047' : '1px solid rgba(56,189,248,0.35)',
    };
  };

  const bannedList = participants.filter((p) => p.banned);
  const filteredPlayers = participants
    .filter((p) => p.name.toLowerCase().includes(searchPlayer.trim().toLowerCase()))
    .slice(0, 60);

  return (
    <div className="host-shell">
      {/* Top Host Navigation Bar */}
      <div
        className="glass-panel-orange"
        style={{
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src="/assets/happy-vivu-mark.png"
            alt="Happy Vivu"
            style={{ height: 34, filter: 'drop-shadow(0 0 10px rgba(255,107,26,0.55))' }}
          />
          <div>
            <div style={{ fontWeight: 900, fontSize: '1.05rem', color: '#fff' }}>
              Host Command Center — Happy Vivu
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              Điều phối đấu trường 2–{roomSettings.maxPlayers} CCU thời gian thực
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className={`badge ${serverOnline ? 'badge-emerald-solid' : 'badge-orange-solid'}`} style={{ padding: '5px 12px' }}>
            {serverOnline ? '• Host Online (WebSocket)' : '• Host Offline'}
          </span>
          <button
            className="btn btn-navy btn-sm"
            onClick={() => {
              sound.click();
              onOpenGuide();
            }}
          >
            <BookOpen size={14} /> Hướng Dẫn
          </button>
          <a
            href={joinUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-orange btn-sm"
            style={{ textDecoration: 'none' }}
            onClick={() => sound.click()}
          >
            <UserCheck size={14} /> Trang Người Chơi ↗
          </a>
        </div>
      </div>

      {/* Host Control Deck */}
      <div
        className="glass-panel"
        style={{
          padding: 18,
          display: 'grid',
          gridTemplateColumns: 'minmax(250px, 1.1fr) minmax(200px, 0.85fr) minmax(290px, 1.15fr)',
          gap: 16,
          alignItems: 'center',
        }}
      >
        {/* Left: QR + PIN */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            onClick={() => setShowQrModal(true)}
            style={{
              width: 82,
              height: 82,
              borderRadius: 10,
              background: '#fff',
              padding: 4,
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: '0 0 18px rgba(255, 107, 26, 0.25)',
            }}
            title="Nhấn để phóng to mã QR"
          >
            {qrUrl ? (
              <img src={qrUrl} alt="QR PIN" style={{ width: '100%', height: '100%', display: 'block' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#081329' }}>
                <QrCode size={42} />
              </div>
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                MÃ PIN THAM GIA
              </span>
              <span className="badge badge-emerald-solid" style={{ fontSize: '0.62rem', padding: '1px 6px' }}>
                TRỰC TIẾP
              </span>
            </div>
            <div className="mono" style={{ fontSize: '2rem', fontWeight: 900, color: '#ff8a3d', lineHeight: 1.1 }}>
              {roomPin}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              <button className="btn btn-navy btn-sm" onClick={() => handleCopy('pin')}>
                {copied === 'pin' ? <Check size={12} color="#34d399" /> : <Copy size={12} />}
                Copy PIN
              </button>
              <button className="btn btn-cyan btn-sm" onClick={() => handleCopy('link')}>
                {copied === 'link' ? <Check size={12} /> : <Link2 size={12} />}
                Copy Link
              </button>
              <button
                className="btn btn-emerald btn-sm"
                onClick={() => {
                  sound.click();
                  onTestPlay();
                }}
              >
                <Gamepad2 size={13} /> Chơi Thử
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowQrModal(true)}>
                <QrCode size={12} /> Mã QR
              </button>
            </div>
          </div>
        </div>

        {/* Center: Live Timer & Active Round */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 7, marginBottom: 8 }}>
            <span className={`badge ${roundPhase === 'running' ? 'badge-amber' : roundPhase === 'paused' ? 'badge-rose' : 'badge-cyan'}`}>
              {roundPhase === 'running'
                ? 'Đang Thi Đấu'
                : roundPhase === 'paused'
                ? 'Tạm Dừng'
                : roundPhase === 'ended'
                ? 'Đã Kết Thúc Vòng'
                : 'Phòng Chờ'}
            </span>
            <span className="badge badge-orange">Vòng {round.id}/{ROUNDS_CONFIG.length}</span>
          </div>
          <div
            className="mono"
            style={{
              display: 'inline-block',
              fontSize: '2.1rem',
              fontWeight: 900,
              padding: '6px 24px',
              borderRadius: 12,
              background: 'rgba(6, 15, 34, 0.9)',
              border: '1.5px solid rgba(255, 138, 61, 0.45)',
              color: '#ffb067',
            }}
          >
            {formatClock(timeLeft)}
          </div>
          <div
            style={{
              marginTop: 7,
              fontSize: '0.82rem',
              fontWeight: 900,
              letterSpacing: '0.09em',
              color: '#ff9c59',
              textTransform: 'uppercase',
            }}
          >
            {round.name}
          </div>
        </div>

        {/* Right: Host Playback Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.7fr 0.8fr', gap: 6 }}>
            <button
              className="btn btn-emerald btn-sm"
              disabled={roundPhase === 'running'}
              onClick={() => {
                sound.click();
                onStartRound();
              }}
            >
              <Play size={13} fill="currentColor" /> Bắt đầu vòng
            </button>
            <button
              className="btn btn-orange btn-sm"
              disabled={roundPhase !== 'running' && roundPhase !== 'paused'}
              onClick={() => {
                sound.click();
                onTogglePause();
              }}
            >
              <Pause size={13} /> {roundPhase === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
            <button
              className="btn btn-cyan btn-sm"
              onClick={() => {
                sound.click();
                onAddTime(30);
              }}
            >
              +30s
            </button>
            <button
              className="btn btn-rose btn-sm"
              onClick={() => {
                sound.click();
                onStopRound();
              }}
            >
              <Square size={12} fill="currentColor" /> Dừng
            </button>
          </div>

          <button
            className="btn btn-navy btn-sm"
            style={{ width: '100%' }}
            onClick={() => {
              sound.click();
              onNextRound();
            }}
          >
            <SkipForward size={14} /> Chuyển sang Vòng tiếp theo ({Math.min(ROUNDS_CONFIG.length, round.id + 1)}/{ROUNDS_CONFIG.length})
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                sound.click();
                onResetRoom();
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                sound.click();
                onNewRoom();
              }}
            >
              <Plus size={13} /> Tạo mới
            </button>
            <button
              className="btn btn-rose btn-sm"
              style={{ opacity: 0.9 }}
              onClick={() => {
                sound.click();
                onCloseRoom();
              }}
            >
              Đóng phòng
            </button>
          </div>
        </div>
      </div>

      {/* 6 Stat Cards */}
      <div className="host-stats-6">
        <div className="glass-panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đã vào</div>
          <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 900, color: '#fff' }}>
            {stats.total}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Còn sống</div>
          <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 900, color: '#fbbf24' }}>
            {stats.alive}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đã xong</div>
          <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 900, color: '#34d399' }}>
            {stats.done}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đang giải</div>
          <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 900, color: '#38bdf8' }}>
            {stats.solving}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Bị loại</div>
          <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 900, color: '#fb7185' }}>
            {stats.eliminated}
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Quota vòng</div>
          <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 900, color: '#ff8a3d' }}>
            {stats.quota}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid rgba(110,155,225,0.18)', paddingBottom: 8 }}>
        <button
          className={`btn btn-sm ${activeTab === 'matrix' ? 'btn-orange' : 'btn-ghost'}`}
          onClick={() => setActiveTab('matrix')}
        >
          <Grid3X3 size={14} /> Đấu Trường Trực Tiếp
        </button>
        <button
          className={`btn btn-sm ${activeTab === 'players' ? 'btn-orange' : 'btn-ghost'}`}
          onClick={() => setActiveTab('players')}
        >
          <Users size={14} /> Danh Sách Người Chơi ({participants.length})
        </button>
        <button
          className={`btn btn-sm ${activeTab === 'security' ? 'btn-orange' : 'btn-ghost'}`}
          onClick={() => setActiveTab('security')}
        >
          <ShieldAlert size={14} /> An Ninh & Danh Sách Ban ({bannedList.length})
        </button>
      </div>

      {/* Tab Body */}
      {activeTab === 'matrix' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.75fr 1fr', gap: 14, alignItems: 'start' }}>
          {/* LIVE PLAYER MATRIX */}
          <div className="glass-panel" style={{ padding: 16, position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ fontWeight: 900, fontSize: '0.88rem', letterSpacing: '0.04em' }}>
                LIVE PLAYER MATRIX
              </div>
              <span className="badge badge-cyan mono">100 Ô (20×5)</span>
            </div>

            <div className="matrix-grid">
              {matrixSlots.map(({ slotNum, player }) => (
                <div
                  key={slotNum}
                  className="matrix-cell"
                  style={getCellStyle(player)}
                  onMouseEnter={() => setHoveredSlot({ slotNum, player })}
                  onMouseLeave={() => setHoveredSlot(null)}
                >
                  {player ? player.initials.slice(0, 1) : ''}
                </div>
              ))}
            </div>

            {/* Hover Info Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                marginTop: 10,
                fontSize: '0.74rem',
              }}
            >
              <div style={{ display: 'flex', gap: 12, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                <span>⬜ Trống</span>
                <span style={{ color: '#38bdf8' }}>🟦 Đang chơi</span>
                <span style={{ color: '#34d399' }}>🟩 Đã xong</span>
                <span style={{ color: '#fb7185' }}>🟥 Bị loại</span>
                <span style={{ color: '#ff8a3d' }}>🟧 Bạn</span>
              </div>

              {hoveredSlot && hoveredSlot.player && (
                <div className="badge badge-orange mono">
                  Slot #{hoveredSlot.slotNum}: {hoveredSlot.player.name} •{' '}
                  {hoveredSlot.player.status === 'done'
                    ? `Đã xong (${hoveredSlot.player.roundTime?.toFixed(2)}s)`
                    : !hoveredSlot.player.alive
                    ? 'Bị loại'
                    : `Đang chơi (${hoveredSlot.player.progress}%)`}
                </div>
              )}
            </div>
          </div>

          {/* TOP 15 SPEEDRUNNERS */}
          <div className="glass-panel" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ fontWeight: 900, fontSize: '0.88rem', letterSpacing: '0.04em' }}>
                TOP 15 SPEEDRUNNERS
              </div>
              <span className="badge badge-emerald-solid">LIVE</span>
            </div>

            <div className="lb-list">
              {top15.map((p, idx) => {
                const isMe = p.id === myPlayerId;
                return (
                <div key={p.id} className={`lb-row ${isMe ? 'is-me' : ''}`}>
                  <span className={`lb-rank ${idx === 0 ? 'r1' : idx === 1 ? 'r2' : idx === 2 ? 'r3' : ''}`}>
                    #{idx + 1}
                  </span>
                  <div className="avatar-dot" style={{ background: p.color }}>
                    {p.avatarUrl ? (
                      <img
                        src={p.avatarUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      p.initials
                    )}
                  </div>
                  <span style={{ flex: 1, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.name} {isMe ? '(Bạn)' : !p.isBot ? '★' : ''}
                  </span>
                  <span className="mono" style={{ color: p.status === 'done' ? '#34d399' : '#38bdf8', fontWeight: 700 }}>
                    {p.status === 'done' && p.roundTime != null ? `✓ ${p.roundTime.toFixed(2)}s` : `${p.progress}%`}
                  </span>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'players' && (
        <div className="glass-panel" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
            <input
              className="hv-input"
              style={{ maxWidth: 320, padding: '8px 12px', fontSize: '0.84rem' }}
              placeholder="Tìm người chơi trong phòng..."
              value={searchPlayer}
              onChange={(e) => setSearchPlayer(e.target.value)}
            />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
              Hiển thị {filteredPlayers.length} / {participants.length} thí sinh
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8 }}>
            {filteredPlayers.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '9px 11px',
                  borderRadius: 10,
                  background: 'rgba(6,15,34,0.75)',
                  border: '1px solid rgba(110,155,225,0.16)',
                }}
              >
                <div className="avatar-dot" style={{ background: p.color }}>{p.initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.name} {p.id === myPlayerId ? '(Bạn)' : !p.isBot ? '• Người thật' : ''}
                  </div>
                  <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {p.banned ? 'Đã Ban' : p.status === 'done' ? `Xong • ${p.roundTime?.toFixed(2)}s` : `${p.progress}%`}
                  </div>
                </div>
                {p.id !== myPlayerId && (
                  <button
                    className={`btn btn-sm ${p.banned ? 'btn-emerald' : 'btn-rose'}`}
                    style={{ padding: '4px 9px', fontSize: '0.7rem' }}
                    onClick={() => onBanToggle(p.id)}
                  >
                    <Ban size={12} /> {p.banned ? 'Mở Ban' : 'Ban'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="glass-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 800 }}>
                An Ninh Phòng Đấu & Danh Sách Ban
              </h3>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 3 }}>
                Kiểm soát quyền Tài khoản Khách và người chơi bị cấm tham gia phòng #{roomPin}
              </div>
            </div>
            <button
              className={`btn btn-sm ${roomSettings.allowGuests ? 'btn-emerald' : 'btn-rose'}`}
              onClick={onToggleGuests}
            >
              {roomSettings.allowGuests ? 'Tài khoản Khách: ĐANG BẬT' : 'Tài khoản Khách: ĐANG TẮT'}
            </button>
          </div>
          {bannedList.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
              Chưa có thí sinh nào bị cấm trong phòng đấu này. Bạn có thể Ban thí sinh từ tab Danh Sách Người Chơi.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {bannedList.map((p) => (
                <div key={p.id} className="lb-row" style={{ padding: '10px 12px' }}>
                  <div className="avatar-dot" style={{ background: p.color }}>{p.initials}</div>
                  <span style={{ flex: 1, fontWeight: 700 }}>{p.name}</span>
                  <button className="btn btn-emerald btn-sm" onClick={() => onBanToggle(p.id)}>
                    Gỡ Ban
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Enlarged QR Modal */}
      {showQrModal && (
        <div className="modal-backdrop" onClick={() => setShowQrModal(false)}>
          <div
            className="glass-panel-orange modal-box"
            style={{ maxWidth: 360, textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>Mã QR Vào Phòng</strong>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowQrModal(false)}>
                <X size={15} />
              </button>
            </div>
            {qrUrl && (
              <img
                src={qrUrl}
                alt="QR"
                style={{ width: 220, height: 220, borderRadius: 12, background: '#fff', padding: 8 }}
              />
            )}
            <div className="mono" style={{ fontSize: '1.8rem', fontWeight: 900, color: '#ff8a3d', marginTop: 10 }}>
              PIN: {roomPin}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Quét mã hoặc nhập 6 số PIN để tham gia Đấu Trường Happy Vivu
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
