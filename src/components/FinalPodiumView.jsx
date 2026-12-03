import React from 'react';
import { Trophy, RotateCcw, Home, Medal, Crown } from 'lucide-react';
import { sound } from '../utils/sound';
import FireworksOverlay from './FireworksOverlay';

function AvatarFace({ player, size, border, shadow }) {
  return (
    <div
      className="avatar-dot"
      style={{
        width: size,
        height: size,
        fontSize: size > 56 ? '1.35rem' : '1.1rem',
        background: player.color,
        border,
        boxShadow: shadow || 'none',
      }}
    >
      {player.avatarUrl ? (
        <img
          src={player.avatarUrl}
          alt={player.name}
          referrerPolicy="no-referrer"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        player.initials
      )}
    </div>
  );
}

export default function FinalPodiumView({ top10, myPlayerId, isAdminPage = false, onPlayAgain, onBackHome }) {
  const first = top10[0];
  const second = top10[1];
  const third = top10[2];
  const rest = top10.slice(3, 5);

  const isMe = (p) => p && (p.id === myPlayerId || (!myPlayerId && !p.isBot));

  return (
    <>
      <FireworksOverlay mode="finale" />
      <div
        style={{
          maxWidth: 800,
          width: '100%',
          margin: '0 auto',
          padding: '28px 16px 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Finale Header */}
        <div className="glass-panel-orange" style={{ padding: '28px 20px', textAlign: 'center' }}>
          <img
            src="/assets/happy-vivu-mark.png"
            alt="Happy Vivu"
            style={{ height: 42, marginBottom: 10, filter: 'drop-shadow(0 0 14px rgba(255,107,26,0.6))' }}
          />
          <div>
            <span className="badge badge-rose" style={{ padding: '4px 14px', fontSize: '0.74rem' }}>
              KẾT THÚC GIẢI ĐẤU
            </span>
          </div>
          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 900,
              marginTop: 10,
              letterSpacing: '-0.02em',
              background: 'linear-gradient(90deg, #fff 10%, #ffb067 60%, #ff6b1a 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            BẢNG XẾP HẠNG CHUNG CUỘC
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: 6 }}>
            Cảm ơn bạn đã tham gia Đấu Trường Happy Vivu — Vui Chu Du!
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            {isAdminPage && (
              <button
                className="btn btn-orange btn-pill"
                onClick={() => {
                  sound.click();
                  onPlayAgain();
                }}
              >
                <RotateCcw size={16} /> Chơi lại từ Vòng 1
              </button>
            )}
            <button
              className="btn btn-cyan btn-pill"
              onClick={() => {
                sound.click();
                onBackHome();
              }}
            >
              <Home size={16} /> Tham gia phòng khác
            </button>
          </div>
        </div>

        {/* Top 5 Glory Podium */}
        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
            <Trophy size={18} color="#fbbf24" />
            <h2 style={{ fontSize: '0.96rem', fontWeight: 900, letterSpacing: '0.03em' }}>
              BỤC VINH QUANG TOP 5 CHUNG CUỘC
            </h2>
          </div>

          {/* Podium #2 - #1 (Glowing Gold Border) - #3 */}
          <div className="podium-grid">
            {/* #2 */}
            {second ? (
              <div className="podium-card second">
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#e2e8f0', fontWeight: 900 }}>
                  <Medal size={20} color="#cbd5e1" /> #2
                </div>
                <AvatarFace player={second} size={52} border="2px solid #cbd5e1" />
                <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                  {second.name} {isMe(second) && '(Bạn)'}
                </div>
                <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {second.totalTime.toFixed(2)}s
                </div>
                <span className="badge badge-emerald-solid">{second.roundsCleared} vòng</span>
              </div>
            ) : (
              <div />
            )}

            {/* #1 Champion with Animated Glowing Golden Border */}
            {first && (
              <div className="podium-card first">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    color: '#fde047',
                    fontWeight: 900,
                    fontSize: '1.06rem',
                    textShadow: '0 0 14px rgba(251, 191, 36, 0.7)',
                  }}
                >
                  <Crown size={22} color="#fbbf24" /> #1 QUÁN QUÂN
                </div>
                <AvatarFace
                  player={first}
                  size={66}
                  border="3px solid #fbbf24"
                  shadow="0 0 26px rgba(251, 191, 36, 0.7)"
                />
                <div style={{ fontWeight: 900, fontSize: '1.1rem' }}>
                  {first.name} {isMe(first) && '(Bạn)'}
                </div>
                <div className="mono" style={{ fontSize: '0.94rem', color: '#fde047', fontWeight: 800 }}>
                  {first.totalTime.toFixed(2)}s
                </div>
                <span className="badge badge-emerald-solid">{first.roundsCleared} vòng</span>
              </div>
            )}

            {/* #3 */}
            {third ? (
              <div className="podium-card third">
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#ff9c59', fontWeight: 900 }}>
                  <Medal size={20} color="#ff8a3d" /> #3
                </div>
                <AvatarFace player={third} size={52} border="2px solid #ff8a3d" />
                <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                  {third.name} {isMe(third) && '(Bạn)'}
                </div>
                <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {third.totalTime.toFixed(2)}s
                </div>
                <span className="badge badge-emerald-solid">{third.roundsCleared} vòng</span>
              </div>
            ) : (
              <div />
            )}
          </div>

          {/* #4 - #5 */}
          {rest.length > 0 && (
            <div className="lb-list">
              {rest.map((p, idx) => (
                <div key={p.id} className={`lb-row ${isMe(p) ? 'is-me' : ''}`} style={{ padding: '9px 13px' }}>
                  <span className="lb-rank">#{idx + 4}</span>
                  <AvatarFace player={p} size={24} border="none" />
                  <span style={{ flex: 1, fontWeight: 700 }}>
                    {p.name} {isMe(p) && '(Bạn)'}
                  </span>
                  <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                    {p.roundsCleared} vòng • {p.totalTime.toFixed(2)}s
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
