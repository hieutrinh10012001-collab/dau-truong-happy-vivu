import React from 'react';
import { Trophy, RotateCcw, Home, Medal } from 'lucide-react';
import { sound } from '../utils/sound';

export default function FinalPodiumView({ top10, onPlayAgain, onBackHome }) {
  const first = top10[0];
  const second = top10[1];
  const third = top10[2];
  const rest = top10.slice(3, 10);

  return (
    <div
      style={{
        maxWidth: 800,
        width: '100%',
        margin: '0 auto',
        padding: '28px 16px 64px',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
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
          <span className="badge badge-orange-solid" style={{ padding: '4px 14px', fontSize: '0.74rem' }}>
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
          <button
            className="btn btn-orange btn-pill"
            onClick={() => {
              sound.click();
              onPlayAgain();
            }}
          >
            <RotateCcw size={16} /> Chơi lại từ Vòng 1
          </button>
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

      {/* Top 10 Glory Podium */}
      <div className="glass-panel" style={{ padding: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
          <Trophy size={18} color="#fbbf24" />
          <h2 style={{ fontSize: '0.96rem', fontWeight: 900, letterSpacing: '0.03em' }}>
            BỤC VINH QUANG TOP 10 CHUNG CUỘC
          </h2>
        </div>

        {/* Podium #2 - #1 - #3 */}
        <div className="podium-grid">
          {/* #2 */}
          {second && (
            <div className="podium-card second">
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#e2e8f0', fontWeight: 900 }}>
                <Medal size={20} color="#cbd5e1" /> #2
              </div>
              <div
                className="avatar-dot"
                style={{ width: 52, height: 52, fontSize: '1.15rem', background: second.color, border: '2px solid #cbd5e1' }}
              >
                {second.initials}
              </div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                {second.name} {!second.isBot && '(Bạn)'}
              </div>
              <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {second.totalTime.toFixed(2)}s
              </div>
              <span className="badge badge-emerald-solid">{second.roundsCleared} vòng</span>
            </div>
          )}

          {/* #1 */}
          {first && (
            <div className="podium-card first">
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#fbbf24', fontWeight: 900, fontSize: '1.05rem' }}>
                <Trophy size={22} color="#fbbf24" /> #1 QUÁN QUÂN
              </div>
              <div
                className="avatar-dot"
                style={{
                  width: 64,
                  height: 64,
                  fontSize: '1.35rem',
                  background: first.color,
                  border: '3px solid #fbbf24',
                  boxShadow: '0 0 22px rgba(251, 191, 36, 0.5)',
                }}
              >
                {first.initials}
              </div>
              <div style={{ fontWeight: 900, fontSize: '1.08rem', color: '#fff' }}>
                {first.name} {!first.isBot && '(Bạn)'}
              </div>
              <div className="mono" style={{ fontSize: '0.92rem', color: '#fde047', fontWeight: 800 }}>
                {first.totalTime.toFixed(2)}s
              </div>
              <span className="badge badge-emerald-solid">{first.roundsCleared} vòng</span>
            </div>
          )}

          {/* #3 */}
          {third && (
            <div className="podium-card third">
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#ff9c59', fontWeight: 900 }}>
                <Medal size={20} color="#ff8a3d" /> #3
              </div>
              <div
                className="avatar-dot"
                style={{ width: 52, height: 52, fontSize: '1.15rem', background: third.color, border: '2px solid #ff8a3d' }}
              >
                {third.initials}
              </div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                {third.name} {!third.isBot && '(Bạn)'}
              </div>
              <div className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {third.totalTime.toFixed(2)}s
              </div>
              <span className="badge badge-emerald-solid">{third.roundsCleared} vòng</span>
            </div>
          )}
        </div>

        {/* #4 - #10 */}
        <div className="lb-list">
          {rest.map((p, idx) => (
            <div key={p.id} className={`lb-row ${!p.isBot ? 'is-me' : ''}`} style={{ padding: '9px 13px' }}>
              <span className="lb-rank">#{idx + 4}</span>
              <div className="avatar-dot" style={{ background: p.color }}>
                {p.initials}
              </div>
              <span style={{ flex: 1, fontWeight: 700 }}>
                {p.name} {!p.isBot && '(Bạn)'}
              </span>
              <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                {p.roundsCleared} vòng • {p.totalTime.toFixed(2)}s
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
