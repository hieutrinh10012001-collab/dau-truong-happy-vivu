import React from 'react';
import { ArrowRight, Trophy, Clock, CheckCircle2, RotateCcw, Crown } from 'lucide-react';
import { ROUNDS_CONFIG, formatClock } from '../data/arenaConfig';
import { sound } from '../utils/sound';
import FireworksOverlay from './FireworksOverlay';

export default function RoundResultView({
  isAdminPage = false,
  serverOnline = false,
  roundIndex,
  myPlayerId,
  myRank,
  myRoundTime,
  eliminated,
  stats,
  top15,
  timeLeft,
  onNextRound,
  onRetryRound,
  onFinishTournament,
}) {
  const round = ROUNDS_CONFIG[roundIndex];
  const isLastRound = roundIndex >= ROUNDS_CONFIG.length - 1;

  return (
    <>
      {!eliminated && <FireworksOverlay mode="round" />}
      <div
        style={{
          maxWidth: 780,
          width: '100%',
          margin: '0 auto',
          padding: '26px 16px 60px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          position: 'relative',
          zIndex: 2,
        }}
      >
      {/* Top Status Banner */}
      <div
        className="glass-panel-orange"
        style={{
          padding: '24px 22px',
          textAlign: 'center',
          borderColor: eliminated ? 'rgba(244, 63, 94, 0.5)' : 'rgba(255, 138, 61, 0.5)',
        }}
      >
        <div style={{ marginBottom: 8 }}>
          <span className={`badge ${eliminated ? 'badge-rose' : 'badge-emerald-solid'}`} style={{ fontSize: '0.76rem', padding: '4px 14px' }}>
            {eliminated ? `DỪNG BƯỚC TẠI VÒNG ${round.id}` : `QUA VÒNG ${round.id}`}
          </span>
        </div>

        <h1 style={{ fontSize: '1.85rem', fontWeight: 900, letterSpacing: '-0.02em', color: '#fff' }}>
          {eliminated ? 'HẾT GIỜ — BỊ LOẠI!' : `HẠNG #${myRank} — AN TOÀN!`}
        </h1>

        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 6 }}>
          {eliminated
            ? `Bạn chưa kịp hoàn thành ${round.name} trong thời gian quy định.`
            : `Thời gian hoàn thành: ${myRoundTime.toFixed(2)}s. Sẵn sàng tiến vào ${isLastRound ? 'Bục Vinh Quang' : `Vòng ${round.id + 1}: ${ROUNDS_CONFIG[roundIndex + 1].name}`}!`}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          {!isAdminPage && serverOnline ? (
            <div
              className="badge badge-orange"
              style={{ padding: '9px 18px', fontSize: '0.84rem' }}
            >
              {eliminated
                ? 'Bạn đã bị loại khỏi giải đấu. Có thể theo dõi Live Top 15 bên dưới.'
                : '⏳ Đang chờ Quản trị viên chuyển sang vòng tiếp theo...'}
            </div>
          ) : !eliminated ? (
            <button
              className="btn btn-orange btn-pill"
              style={{ padding: '11px 24px', fontSize: '0.95rem' }}
              onClick={() => {
                sound.click();
                if (isLastRound) onFinishTournament();
                else onNextRound();
              }}
            >
              {isLastRound ? (
                <>
                  <Trophy size={17} /> Xem Bảng Xếp Hạng Chung Cuộc
                </>
              ) : (
                <>
                  Vào Vòng {round.id + 1}: {ROUNDS_CONFIG[roundIndex + 1].name}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          ) : (
            <>
              <button
                className="btn btn-orange btn-pill"
                onClick={() => {
                  sound.click();
                  onRetryRound();
                }}
              >
                <RotateCcw size={16} /> Thử lại Vòng {round.id}
              </button>
              <button
                className="btn btn-navy btn-pill"
                onClick={() => {
                  sound.click();
                  onFinishTournament();
                }}
              >
                Xem Bảng Xếp Hạng
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Top 15 Leaderboard Card */}
      <div className="glass-panel" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ fontWeight: 900, fontSize: '0.94rem', letterSpacing: '0.03em' }}>LIVE TOP 15</div>
          <span className="badge badge-cyan mono">
            <Clock size={12} /> {formatClock(timeLeft)}
          </span>
        </div>

        {/* 4 Summary Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 14 }}>
          <div className="stat-mini-box">
            <div className="stat-mini-label">Hoàn thành</div>
            <div className="stat-mini-val" style={{ color: '#34d399' }}>{stats.done}</div>
          </div>
          <div className="stat-mini-box">
            <div className="stat-mini-label">Đang giải</div>
            <div className="stat-mini-val" style={{ color: '#38bdf8' }}>{stats.solving}</div>
          </div>
          <div className="stat-mini-box">
            <div className="stat-mini-label">Bị loại</div>
            <div className="stat-mini-val" style={{ color: '#fb7185' }}>{stats.eliminated}</div>
          </div>
          <div className="stat-mini-box">
            <div className="stat-mini-label">Còn lại</div>
            <div className="stat-mini-val" style={{ color: '#fbbf24' }}>{stats.alive}</div>
          </div>
        </div>

        {/* Top 15 List */}
        <div className="lb-list">
          {top15.map((p, idx) => {
            const isMe = p.id === myPlayerId || (!myPlayerId && !p.isBot);
            const isTop1 = idx === 0;
            return (
            <div
              key={p.id}
              className={`lb-row ${isTop1 ? 'is-top1' : ''} ${isMe ? 'is-me' : ''}`}
              style={{ padding: '8px 12px' }}
            >
              <span className={`lb-rank ${idx === 0 ? 'r1' : idx === 1 ? 'r2' : idx === 2 ? 'r3' : ''}`}>
                #{idx + 1}
              </span>
              <div
                className="avatar-dot"
                style={{
                  background: p.color,
                  border: isTop1 ? '2px solid #fbbf24' : 'none',
                  boxShadow: isTop1 ? '0 0 10px rgba(251, 191, 36, 0.7)' : 'none',
                }}
              >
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
              <span
                style={{
                  flex: 1,
                  fontWeight: isTop1 ? 800 : 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {isTop1 && <Crown size={14} color="#fbbf24" style={{ flexShrink: 0 }} />}
                {p.name} {isMe && '(Bạn)'}
              </span>
              <span className="mono" style={{ color: '#34d399', fontWeight: 700, fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                <CheckCircle2 size={13} />
                {p.roundTime != null ? `${p.roundTime.toFixed(2)}s` : `${p.progress}%`}
                {p.totalTime > 0 && (
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    (Tổng: {p.totalTime.toFixed(2)}s)
                  </span>
                )}
              </span>
            </div>
            );
          })}
        </div>
      </div>
    </div>
    </>
  );
}
