import React from 'react';
import { ArrowRight, Trophy, Clock, CheckCircle2, RotateCcw, Crown, Flame } from 'lucide-react';
import { ROUNDS_CONFIG, formatClock } from '../data/arenaConfig';
import { sound } from '../utils/sound';
import FireworksOverlay from './FireworksOverlay';

function AvatarCell({ p, isTop1 }) {
  return (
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
  );
}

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
  participants = [],
  timeLeft,
  onNextRound,
  onRetryRound,
  onFinishTournament,
}) {
  const round = ROUNDS_CONFIG[roundIndex] || ROUNDS_CONFIG[0];
  const isLastRound = roundIndex >= ROUNDS_CONFIG.length - 1;

  // Split into Top 10 Done + Racing / Chưa hoàn thành (exact match to Image 3!)
  const sourceList = participants.length > 0 ? participants.filter((p) => p.alive && !p.banned) : top15;
  const doneTop10 = [...sourceList]
    .filter((p) => p.status === 'done')
    .sort((a, b) => (a.roundTime ?? 999) - (b.roundTime ?? 999))
    .slice(0, 10);

  const racingList = [...sourceList]
    .filter((p) => p.status !== 'done')
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 6);

  return (
    <>
      {!eliminated && <FireworksOverlay mode="round" />}
      <div
        style={{
          maxWidth: 780,
          width: '100%',
          margin: '0 auto',
          padding: '26px 16px 68px',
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
            borderColor: eliminated ? 'rgba(244, 63, 94, 0.55)' : 'rgba(255, 118, 36, 0.65)',
          }}
        >
          <div style={{ marginBottom: 8 }}>
            <span
              className={`badge ${eliminated ? 'badge-rose' : 'badge-emerald-solid'}`}
              style={{ fontSize: '0.76rem', padding: '4px 14px' }}
            >
              {eliminated ? `DỪNG BƯỚC TẠI VÒNG ${round.id}/6` : `QUA VÒNG ${round.id} / 6`}
            </span>
          </div>

          <h1
            style={{
              fontSize: '1.9rem',
              fontWeight: 900,
              letterSpacing: '-0.02em',
              color: eliminated ? '#fda4af' : '#ff9c59',
            }}
          >
            {eliminated ? 'HẾT GIỜ — BỊ LOẠI!' : `HẠNG #${myRank} — AN TOÀN!`}
          </h1>

          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            {eliminated
              ? `Bạn chưa kịp hoàn thành ${round.name} trong thời gian quy định.`
              : `Thời gian hoàn thành: ${myRoundTime.toFixed(2)}s. Đang chờ các người chơi khác tiến vào ${
                  isLastRound ? 'Bục Vinh Quang Chung Cuộc' : `Vòng ${round.id + 1}: ${ROUNDS_CONFIG[roundIndex + 1].name}`
                }...`}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            {!isAdminPage && serverOnline ? (
              <div className="badge badge-orange" style={{ padding: '9px 18px', fontSize: '0.84rem' }}>
                {eliminated
                  ? 'Bạn đã bị loại khỏi giải đấu. Có thể theo dõi TOP 10 & ĐANG ĐUA bên dưới.'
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
                  Xem Bảng Xếp Hạng Chung Cuộc
                </button>
              </>
            )}
          </div>
        </div>

        {/* TOP 10 & ĐANG ĐUA Card (matches screenshot 3!) */}
        <div className="glass-panel" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ fontWeight: 900, fontSize: '0.94rem', letterSpacing: '0.03em', color: '#ff9c59' }}>
              TOP 10 &amp; ĐANG ĐUA ({doneTop10.length + racingList.length})
            </div>
            <span className="badge badge-cyan mono">
              <Clock size={12} /> {timeLeft > 0 ? formatClock(timeLeft) : 'KẾT THÚC VÒNG'}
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
              <div className="stat-mini-val" style={{ color: '#ff8a3d' }}>{stats.alive}</div>
            </div>
          </div>

          {/* Top 10 Completed Players */}
          <div className="lb-list">
            {doneTop10.map((p, idx) => {
              const isMe = p.id === myPlayerId || (!myPlayerId && !p.isBot);
              const isTop1 = idx === 0;
              return (
                <div
                  key={p.id}
                  className={`lb-row ${isTop1 ? 'is-top1' : ''} ${isMe ? 'is-me' : ''}`}
                  style={{
                    padding: '9px 12px',
                    background: isTop1
                      ? undefined
                      : 'linear-gradient(90deg, rgba(16, 185, 129, 0.16), rgba(11, 27, 56, 0.82))',
                    borderColor: isTop1 ? undefined : 'rgba(52, 211, 153, 0.25)',
                  }}
                >
                  <span className={`lb-rank ${idx === 0 ? 'r1' : idx === 1 ? 'r2' : idx === 2 ? 'r3' : ''}`}>
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                  </span>
                  <AvatarCell p={p} isTop1={isTop1} />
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
                  <span
                    className="mono"
                    style={{
                      color: '#34d399',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <CheckCircle2 size={13} />
                    {p.roundTime != null ? `${p.roundTime.toFixed(2)}s` : 'Xong'}
                    {p.totalTime > 0 && (
                      <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                        • Tổng: {p.totalTime.toFixed(2)}s
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Racing / Chưa hoàn thành Section */}
          {racingList.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  color: '#ff9c59',
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: 'rgba(255, 107, 26, 0.12)',
                  border: '1px solid rgba(255, 138, 61, 0.3)',
                  marginBottom: 8,
                }}
              >
                <Flame size={14} color="#ff6b1a" />
                Đang bám đuổi / Chưa hoàn thành
              </div>

              <div className="lb-list" style={{ marginTop: 0 }}>
                {racingList.map((p) => {
                  const isMe = p.id === myPlayerId;
                  return (
                    <div
                      key={p.id}
                      className={`lb-row ${isMe ? 'is-me' : ''}`}
                      style={{
                        padding: '8px 12px',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      {/* Live progress background bar */}
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: `${Math.min(100, Math.max(4, p.progress))}%`,
                          background: 'linear-gradient(90deg, rgba(255,107,26,0.22), rgba(56,189,248,0.16))',
                          transition: 'width 0.4s ease',
                          pointerEvents: 'none',
                        }}
                      />
                      <span
                        className="badge badge-cyan"
                        style={{ fontSize: '0.62rem', padding: '2px 6px', position: 'relative', zIndex: 1 }}
                      >
                        Đua
                      </span>
                      <div style={{ position: 'relative', zIndex: 1 }}>
                        <AvatarCell p={p} isTop1={false} />
                      </div>
                      <span
                        style={{
                          flex: 1,
                          fontWeight: 700,
                          position: 'relative',
                          zIndex: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {p.name} {isMe && '(Bạn)'}
                      </span>
                      <span
                        className="mono"
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          color: '#ffb067',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                        }}
                      >
                        {p.progress}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
