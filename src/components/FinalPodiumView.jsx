import React from 'react';
import { Trophy, RotateCcw, Home, Medal, Crown, Award, Clock, CheckCircle2 } from 'lucide-react';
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

export default function FinalPodiumView({
  top10,
  myPlayerId,
  isAdminPage = false,
  onPlayAgain,
  onBackHome,
}) {
  const first = top10[0];
  const second = top10[1];
  const third = top10[2];
  const rest = top10.slice(3, 10);

  const isMe = (p) => p && (p.id === myPlayerId || (!myPlayerId && !p.isBot));
  const myIndex = top10.findIndex((p) => isMe(p));
  const myEntry = myIndex >= 0 ? top10[myIndex] : null;

  return (
    <>
      <FireworksOverlay mode="finale" />
      <div
        style={{
          maxWidth: 840,
          width: '100%',
          margin: '0 auto',
          padding: '28px 16px 76px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Grand Finale Header */}
        <div className="glass-panel-orange" style={{ padding: '30px 22px', textAlign: 'center' }}>
          <img
            src="/assets/happy-vivu-logo.png"
            alt="Happy Vivu"
            className="brand-logo-img"
            style={{ height: 58, marginBottom: 10 }}
          />
          <div>
            <span className="badge badge-orange-solid" style={{ padding: '5px 16px', fontSize: '0.76rem' }}>
              🏆 KẾT THÚC GIẢI ĐẤU • 6 VÒNG SINH TỒN
            </span>
          </div>
          <h1
            style={{
              fontSize: '2.15rem',
              fontWeight: 900,
              marginTop: 10,
              letterSpacing: '-0.02em',
              background: 'linear-gradient(90deg, #ffffff 10%, #ffb067 55%, #ff6b1a 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            BẢNG XẾP HẠNG CHUNG CUỘC
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 6 }}>
            Chúc mừng các chiến binh xuất sắc nhất của <strong>Đấu Trường Happy Vivu — Vui Chu Du</strong>!
          </p>

          {/* Personal Summary Strip */}
          {myEntry && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
                justifyContent: 'center',
                marginTop: 16,
                padding: '10px 18px',
                borderRadius: 14,
                background: 'rgba(255, 107, 26, 0.14)',
                border: '1.5px solid rgba(255, 138, 61, 0.5)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 800, color: '#ffb067' }}>
                <Award size={16} color="#fbbf24" /> Thành tích của bạn: <strong style={{ color: '#fff' }}>Hạng #{myIndex + 1}</strong>
              </span>
              <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', color: '#34d399', fontWeight: 700 }}>
                <CheckCircle2 size={14} /> {myEntry.roundsCleared}/6 vòng
              </span>
              <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', color: '#fde047', fontWeight: 700 }}>
                <Clock size={14} /> {myEntry.totalTime.toFixed(2)}s
              </span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            {isAdminPage && (
              <button
                className="btn btn-orange btn-pill"
                onClick={() => {
                  sound.click();
                  onPlayAgain();
                }}
              >
                <RotateCcw size={16} /> Bắt đầu mùa giải mới (Vòng 1)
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

        {/* Glory Podium */}
        <div className="glass-panel" style={{ padding: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={20} color="#fbbf24" />
              <h2 style={{ fontSize: '1rem', fontWeight: 900, letterSpacing: '0.03em', color: '#ff9c59' }}>
                BỤC VINH QUANG CHUNG CUỘC
              </h2>
            </div>
            <span className="badge badge-orange">TOP 5 VINH DANH</span>
          </div>

          {/* Podium #2 - #1 (Glowing Orange-Gold Border) - #3 */}
          <div className="podium-grid">
            {second ? (
              <div className="podium-card second">
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#e2e8f0', fontWeight: 900 }}>
                  <Medal size={20} color="#cbd5e1" /> Á QUÂN #2
                </div>
                <AvatarFace player={second} size={54} border="2px solid #cbd5e1" />
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {second.name} {isMe(second) && '(Bạn)'}
                </div>
                <div className="mono" style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {second.totalTime.toFixed(2)}s
                </div>
                <span className="badge badge-emerald-solid">{second.roundsCleared} vòng</span>
              </div>
            ) : (
              <div />
            )}

            {first && (
              <div className="podium-card first">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    color: '#fde047',
                    fontWeight: 900,
                    fontSize: '1.08rem',
                    textShadow: '0 0 14px rgba(251, 191, 36, 0.75)',
                  }}
                >
                  <Crown size={24} color="#fbbf24" /> #1 QUÁN QUÂN
                </div>
                <AvatarFace
                  player={first}
                  size={70}
                  border="3px solid #fbbf24"
                  shadow="0 0 28px rgba(255, 168, 38, 0.8)"
                />
                <div style={{ fontWeight: 900, fontSize: '1.14rem' }}>
                  {first.name} {isMe(first) && '(Bạn)'}
                </div>
                <div className="mono" style={{ fontSize: '0.96rem', color: '#fde047', fontWeight: 800 }}>
                  {first.totalTime.toFixed(2)}s
                </div>
                <span className="badge badge-orange-solid">{first.roundsCleared} vòng xuất sắc</span>
              </div>
            )}

            {third ? (
              <div className="podium-card third">
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#ff9c59', fontWeight: 900 }}>
                  <Medal size={20} color="#ff8a3d" /> HẠNG #3
                </div>
                <AvatarFace player={third} size={54} border="2px solid #ff8a3d" />
                <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                  {third.name} {isMe(third) && '(Bạn)'}
                </div>
                <div className="mono" style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {third.totalTime.toFixed(2)}s
                </div>
                <span className="badge badge-emerald-solid">{third.roundsCleared} vòng</span>
              </div>
            ) : (
              <div />
            )}
          </div>

          {/* #4 - #10 */}
          {rest.length > 0 && (
            <div className="lb-list">
              {rest.map((p, idx) => (
                <div key={p.id} className={`lb-row ${isMe(p) ? 'is-me' : ''}`} style={{ padding: '10px 14px' }}>
                  <span className="lb-rank">#{idx + 4}</span>
                  <AvatarFace player={p} size={26} border="none" />
                  <span style={{ flex: 1, fontWeight: 700 }}>
                    {p.name} {isMe(p) && '(Bạn)'}
                  </span>
                  <span className="mono" style={{ fontSize: '0.82rem', color: '#ffb067', fontWeight: 800 }}>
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
