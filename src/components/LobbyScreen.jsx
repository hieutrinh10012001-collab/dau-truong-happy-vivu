import React, { useState } from 'react';
import {
  Copy,
  Link2,
  LogOut,
  Users,
  Search,
  Puzzle,
  CircleDot,
  Grid2X2,
  GitBranch,
  Pickaxe,
  LayoutGrid,
  Play,
  Crown,
  Check,
  Megaphone,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { ROUNDS_CONFIG, PRESET_AVATARS, getRoundQuota } from '../data/arenaConfig';
import { sound } from '../utils/sound';

const ROUND_ICONS = {
  memory1: Grid2X2,
  lines98: CircleDot,
  tetris: LayoutGrid,
  onet: GitBranch,
  goldminer: Pickaxe,
  jigsaw: Puzzle,
};

export default function LobbyScreen({
  isAdminPage = false,
  roomPin,
  roomSettings,
  serverOnline,
  myPlayerId,
  playerProfile,
  participants,
  onLeaveRoom,
  onStartRound,
  onOpenHostCenter,
}) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState('');

  const myAvatar = PRESET_AVATARS.find((a) => a.id === playerProfile.avatarId) || PRESET_AVATARS[0];

  const handleCopy = (type) => {
    sound.click();
    const text =
      type === 'pin'
        ? roomPin
        : `${window.location.origin}/?pin=${roomPin}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(type);
    setTimeout(() => setCopied(''), 1800);
  };

  const filtered = participants.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const shown = filtered.slice(0, 36);

  return (
    <div className="lobby-container">
      {/* Top Arena Header */}
      <div className="glass-panel-orange lobby-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            className="avatar-dot"
            style={{
              width: 54,
              height: 54,
              fontSize: '1.5rem',
              background: myAvatar.bg,
              border: '2px solid #ff8a3d',
              boxShadow: '0 0 18px rgba(255, 107, 26, 0.45)',
            }}
          >
            {playerProfile.avatarImg ? (
              <img
                src={playerProfile.avatarImg}
                alt="me"
                referrerPolicy="no-referrer"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              myAvatar.label
            )}
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
              MÃ PIN ĐẤU TRƯỜNG • HAPPY VIVU
            </div>
            <div
              className="mono"
              style={{
                fontSize: '2.1rem',
                fontWeight: 900,
                lineHeight: 1.08,
                color: '#ff8a3d',
                letterSpacing: '0.08em',
              }}
            >
              {roomPin}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 4, flexWrap: 'wrap' }}>
              <span className="badge badge-orange-solid">Bạn: {playerProfile.name}</span>
              <span className="badge badge-emerald-solid">
                {serverOnline ? 'Đã kết nối Online' : 'Đã kết nối (Offline)'}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
              NGƯỜI CHƠI ĐÃ VÀO
            </div>
            <div className="mono" style={{ fontSize: '1.55rem', fontWeight: 900, color: '#38bdf8' }}>
              {participants.length} <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>/ {roomSettings.maxPlayers}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {isAdminPage && (
              <button
                className="btn btn-navy btn-sm"
                onClick={() => {
                  sound.click();
                  onOpenHostCenter();
                }}
              >
                <Crown size={14} color="#fbbf24" /> Bảng Host
              </button>
            )}
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                sound.click();
                onLeaveRoom();
              }}
            >
              <LogOut size={14} /> Rời phòng
            </button>
          </div>
        </div>
      </div>

      {/* Invite Friends Banner */}
      <div
        className="glass-panel"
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
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'rgba(255, 107, 26, 0.16)',
              border: '1px solid rgba(255, 138, 61, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ff8a3d',
            }}
          >
            <Megaphone size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>Mời bạn bè cùng thi đấu</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Chia sẻ mã PIN hoặc Link trực tiếp để mời bạn bè vào chung phòng Đấu Trường Happy Vivu
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-navy btn-sm" onClick={() => handleCopy('pin')}>
            {copied === 'pin' ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
            {copied === 'pin' ? 'Đã copy PIN' : 'Copy PIN'}
          </button>
          <button className="btn btn-orange btn-sm" onClick={() => handleCopy('link')}>
            {copied === 'link' ? <Check size={14} /> : <Link2 size={14} />}
            {copied === 'link' ? 'Đã copy Link' : 'Copy Link'}
          </button>
        </div>
      </div>

      {/* Main 2-column Lobby Body */}
      <div className="lobby-grid">
        {/* Left: Participants */}
        <div className="glass-panel" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={16} color="#ff8a3d" />
              <h2 style={{ fontSize: '0.9rem', fontWeight: 800, letterSpacing: '0.03em' }}>
                NGƯỜI ĐÃ THAM GIA
              </h2>
              <span className="badge badge-cyan">{participants.length} thí sinh</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={14}
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                className="hv-input"
                style={{ padding: '8px 12px 8px 32px', fontSize: '0.8rem' }}
                placeholder="Tìm tên thí sinh..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              Đang xem {shown.length} / {filtered.length}
            </span>
          </div>

          <div className="participant-grid">
            {shown.map((p, idx) => {
              const isMe = p.id === myPlayerId || (!myPlayerId && !p.isBot);
              return (
              <div key={p.id} className={`participant-pill ${isMe ? 'is-me' : ''}`}>
                <span className="mono" style={{ fontSize: '0.68rem', color: isMe ? '#ffb067' : 'var(--text-muted)' }}>
                  #{idx + 1}
                </span>
                <div
                  className="avatar-dot"
                  style={{
                    width: 20,
                    height: 20,
                    fontSize: '0.62rem',
                    background: isMe ? myAvatar.bg : p.color,
                  }}
                >
                  {isMe && playerProfile.avatarImg ? (
                    <img
                      src={playerProfile.avatarImg}
                      alt=""
                      referrerPolicy="no-referrer"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : p.avatarUrl ? (
                    <img
                      src={p.avatarUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : isMe ? (
                    myAvatar.label
                  ) : (
                    p.initials
                  )}
                </div>
                <span>
                  {p.name} {isMe && '(Bạn)'}
                </span>
                {!p.isBot && !isMe && (
                  <span style={{ fontSize: '0.62rem', color: '#38bdf8', fontWeight: 800 }}>LIVE</span>
                )}
                {idx < 3 && <Check size={12} color="#34d399" />}
              </div>
              );
            })}
          </div>
        </div>

        {/* Right: 6-Round Roadmap (Modern Orange Header matching Image 1) */}
        <div className="glass-panel-orange" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ fontSize: '0.96rem', fontWeight: 900, letterSpacing: '0.03em', color: '#ff8a3d' }}>
                ĐẤU TRƯỜNG HAPPY VIVU
              </h2>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Giải đấu giao lưu sinh tồn — Vui Chu Du
              </div>
            </div>
            <span className="badge badge-orange-solid">6 VÒNG</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className="badge badge-orange" style={{ fontSize: '0.66rem' }}>
              <Zap size={11} /> Xếp hạng: Vòng cuối
            </span>
            <span className="badge badge-cyan" style={{ fontSize: '0.66rem' }}>
              Tối đa {roomSettings.maxPlayers}
            </span>
            <span className="badge badge-emerald" style={{ fontSize: '0.66rem' }}>
              <ShieldCheck size={11} /> {roomSettings.allowGuests ? 'Google & Khách' : 'Yêu cầu Google'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {ROUNDS_CONFIG.map((r, idx) => {
              const Icon = ROUND_ICONS[r.key] || Puzzle;
              const quota = getRoundQuota(idx, participants.length);
              return (
                <div
                  key={r.id}
                  className={`round-card ${idx === 0 ? 'active' : ''}`}
                  style={{ cursor: isAdminPage || !serverOnline ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (!isAdminPage && serverOnline) return;
                    sound.click();
                    onStartRound(idx);
                  }}
                  title={
                    isAdminPage || !serverOnline
                      ? `Nhấn để vào ngay Vòng ${r.id}: ${r.name}`
                      : `Vòng ${r.id}: ${r.name}`
                  }
                >
                  <div
                    className="round-icon-box"
                    style={{
                      color: r.accent,
                      borderColor: `${r.accent}55`,
                      background: `${r.accent}1a`,
                    }}
                  >
                    <Icon size={22} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#fff' }}>
                      Vòng {r.id}: {r.name}
                    </div>
                    <div style={{ marginTop: 3 }}>
                      <span className="badge badge-cyan" style={{ fontSize: '0.64rem', padding: '1px 7px' }}>
                        {r.tier}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.35 }}>
                      {r.shortDesc}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <span className="badge badge-emerald-solid" style={{ fontSize: '0.7rem' }}>
                      Top {quota}
                    </span>
                    <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 5 }}>
                      {roomSettings.roundDuration}s
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {isAdminPage || !serverOnline ? (
            <>
              <button
                className="btn btn-orange"
                style={{ width: '100%', padding: '13px', fontSize: '0.96rem', marginTop: 4 }}
                onClick={() => {
                  sound.click();
                  onStartRound(0);
                }}
              >
                <Play size={18} fill="currentColor" />
                Bắt đầu Đấu Trường (Vòng 1/6)
              </button>
              <div style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Mẹo: Bạn có thể nhấn trực tiếp vào bất kỳ vòng nào ở trên để chơi thử ngay!
              </div>
            </>
          ) : (
            <div
              style={{
                marginTop: 4,
                padding: '13px 16px',
                borderRadius: 12,
                background: 'rgba(255, 107, 26, 0.14)',
                border: '1px solid rgba(255, 138, 61, 0.45)',
                textAlign: 'center',
                fontSize: '0.86rem',
                fontWeight: 800,
                color: '#ffb067',
              }}
            >
              ⏳ Đang chờ Quản trị viên bắt đầu Vòng 1...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
