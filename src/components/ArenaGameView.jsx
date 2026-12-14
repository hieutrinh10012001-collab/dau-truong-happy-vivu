import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  RotateCcw,
  Target,
  Keyboard,
  ArrowLeft,
  Crown,
  CheckCircle2,
  SkipForward,
} from 'lucide-react';
import { ROUNDS_CONFIG, formatClock } from '../data/arenaConfig';
import { sound } from '../utils/sound';
import JigsawShift from '../games/JigsawShift';
import MemoryMatch from '../games/MemoryMatch';
import Lines98 from '../games/Lines98';
import TetrisSprint from '../games/TetrisSprint';
import OnetConnect from '../games/OnetConnect';
import GoldMiner from '../games/GoldMiner';
import RoundIntroOverlay from './RoundIntroOverlay';

export default function ArenaGameView({
  isAdminPage = false,
  roundIndex,
  timeLeft,
  roomSettings,
  jigsawImageIndex,
  jigsawImageName,
  myPlayerId,
  roundPhase,
  stats,
  top15,
  myProgress,
  onMyProgress,
  onMyComplete,
  onOpenGuide,
  onBackLobby,
  onOpenHost,
  onSelectRound,
}) {
  const [resetTrigger, setResetTrigger] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const round = ROUNDS_CONFIG[roundIndex] || ROUNDS_CONFIG[0];

  // Trigger 3-2-1 Round Intro Card every time a new round begins
  useEffect(() => {
    setShowIntro(true);
  }, [roundIndex]);

  const handleIntroFinish = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleResetPuzzle = () => {
    sound.click();
    setResetTrigger((n) => n + 1);
  };

  return (
    <div className="arena-shell">
      {/* Top Bar */}
      <header className="arena-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="btn btn-ghost btn-sm"
            style={{ padding: '5px 9px' }}
            onClick={() => {
              sound.click();
              onBackLobby();
            }}
            title="Quay lại phòng chờ"
          >
            <ArrowLeft size={14} />
          </button>

          <img
            src="/assets/happy-vivu-mark.png"
            alt="Happy Vivu"
            style={{ height: 24, filter: 'drop-shadow(0 0 8px rgba(255,107,26,0.5))' }}
          />

          <span className="badge badge-orange-solid mono" style={{ fontSize: '0.75rem' }}>
            V{round.id}/{ROUNDS_CONFIG.length}
          </span>
          <strong style={{ fontSize: '0.96rem', letterSpacing: '-0.01em' }}>{round.name}</strong>
          <span className="badge badge-emerald-solid mono" style={{ fontSize: '0.72rem' }}>
            Suất: {stats.done}/{stats.quota}
          </span>
        </div>

        {/* Center Countdown */}
        <div className={`timer-pill ${timeLeft <= 30 ? 'urgent' : ''}`}>
          {formatClock(timeLeft)}
        </div>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isAdminPage && (
            <button
              className="btn btn-navy btn-sm"
              onClick={() => {
                sound.click();
                onOpenHost();
              }}
            >
              <Crown size={14} color="#fbbf24" /> Host
            </button>
          )}
          <button
            className="btn btn-navy btn-sm"
            onClick={() => {
              sound.click();
              onOpenGuide();
            }}
          >
            <BookOpen size={14} /> Hướng Dẫn
          </button>
        </div>
      </header>

      {/* Main 3-Column Arena Grid */}
      <main className="arena-main">
        {/* Left Column: Round Info + Instructions */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="glass-panel sidebar-card">
            <div style={{ fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.04em', color: '#ffb067' }}>
              THÔNG TIN VÒNG
            </div>
            <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.45 }}>
              {round.shortDesc}
            </p>

            <div className="stat-mini-grid">
              <div className="stat-mini-box">
                <div className="stat-mini-label">Hoàn thành</div>
                <div className="stat-mini-val" style={{ color: '#34d399' }}>
                  {stats.done}
                </div>
              </div>
              <div className="stat-mini-box">
                <div className="stat-mini-label">Đang giải</div>
                <div className="stat-mini-val" style={{ color: '#38bdf8' }}>
                  {stats.solving}
                </div>
              </div>
              <div className="stat-mini-box">
                <div className="stat-mini-label">Bị loại</div>
                <div className="stat-mini-val" style={{ color: '#fb7185' }}>
                  {stats.eliminated}
                </div>
              </div>
              <div className="stat-mini-box">
                <div className="stat-mini-label">Còn lại</div>
                <div className="stat-mini-val" style={{ color: '#fbbf24' }}>
                  {stats.alive}
                </div>
              </div>
            </div>

            {(round.key === 'lines98' || round.key === 'onet' || round.key === 'goldminer') && (
              <button
                className="btn btn-navy btn-sm"
                style={{ width: '100%', marginTop: 10 }}
                onClick={handleResetPuzzle}
              >
                <RotateCcw size={13} /> Chơi lại ván này
              </button>
            )}
          </div>

          <div className="glass-panel sidebar-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.04em' }}>HƯỚNG DẪN</span>
              <button
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 8px', fontSize: '0.68rem' }}
                onClick={() => {
                  sound.click();
                  onOpenGuide();
                }}
              >
                Chi tiết ↗
              </button>
            </div>

            <div style={{ marginBottom: 10 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: '#ff8a3d',
                  marginBottom: 4,
                }}
              >
                <Target size={12} /> MỤC TIÊU
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {round.shortDesc}
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: '#38bdf8',
                  marginBottom: 6,
                }}
              >
                <Keyboard size={12} /> PHÍM TẮT & THAO TÁC
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {round.controls.map((ctrl, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '7px 9px',
                      borderRadius: 9,
                      background: 'rgba(6, 15, 34, 0.78)',
                      border: '1px solid rgba(110, 155, 225, 0.14)',
                    }}
                  >
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: '#fff' }}>{ctrl.title}</div>
                    <div
                      style={{
                        marginTop: 3,
                        fontSize: '0.69rem',
                        color: '#6ee7b7',
                        background: 'rgba(16, 185, 129, 0.12)',
                        padding: '3px 7px',
                        borderRadius: 6,
                        display: 'inline-block',
                      }}
                    >
                      👉 {ctrl.hint}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Round Switcher — Admin test mode only */}
          {isAdminPage && (
            <div className="glass-panel sidebar-card" style={{ padding: 11 }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#ffb067', marginBottom: 7 }}>
                CHUYỂN NHANH 6 VÒNG (HOST)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
                {ROUNDS_CONFIG.map((r, idx) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`btn btn-sm mono ${idx === roundIndex ? 'btn-orange' : 'btn-navy'}`}
                    style={{ padding: '6px 0', fontSize: '0.72rem' }}
                    onClick={() => {
                      sound.click();
                      onSelectRound(idx);
                    }}
                    title={`Vòng ${r.id}: ${r.name}`}
                  >
                    V{r.id}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Center Stage: Active Puzzle Game */}
        <section className="game-stage-panel">
          <div style={{ position: 'absolute', top: 12, left: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="badge badge-orange mono">Tiến độ của bạn: {myProgress}%</span>
            {roundPhase === 'paused' && (
              <span className="badge badge-rose">HOST ĐANG TẠM DỪNG</span>
            )}
          </div>

          {!showIntro && round.key === 'memory1' && (
            <MemoryMatch
              key={`memory1-${roundIndex}-${roomSettings.memory1Pairs || 8}`}
              pairCount={roomSettings.memory1Pairs || 8}
              onProgress={onMyProgress}
              onComplete={onMyComplete}
            />
          )}
          {!showIntro && round.key === 'lines98' && (
            <Lines98
              key={`lines98-${roundIndex}-${resetTrigger}-${roomSettings.lines98Target || 250}-${roomSettings.lines98Colors || 7}`}
              targetScore={roomSettings.lines98Target || 250}
              numColors={roomSettings.lines98Colors || 7}
              onProgress={onMyProgress}
              onComplete={onMyComplete}
            />
          )}
          {!showIntro && round.key === 'tetris' && (
            <TetrisSprint
              key={`tetris-${roundIndex}-${resetTrigger}-${roomSettings.tetrisTarget || 15}`}
              targetLines={roomSettings.tetrisTarget || 15}
              onProgress={onMyProgress}
              onComplete={onMyComplete}
            />
          )}
          {!showIntro && round.key === 'onet' && (
            <OnetConnect
              key={`onet-${roundIndex}-${resetTrigger}-${roomSettings.onetSize || '12x8'}-${roomSettings.onetGravity !== false}`}
              sizeKey={roomSettings.onetSize || '12x8'}
              gravity={roomSettings.onetGravity !== false}
              onProgress={onMyProgress}
              onComplete={onMyComplete}
            />
          )}
          {!showIntro && round.key === 'goldminer' && (
            <GoldMiner
              key={`goldminer-${roundIndex}-${resetTrigger}-${roomSettings.goldTarget || 1200}`}
              targetScore={roomSettings.goldTarget || 1200}
              enableDiamonds={roomSettings.goldDiamonds !== false}
              enablePigs={roomSettings.goldPigs !== false}
              enableTnt={roomSettings.goldTnt !== false}
              onProgress={onMyProgress}
              onComplete={onMyComplete}
            />
          )}
          {!showIntro && round.key === 'jigsaw' && (
            <JigsawShift
              key={`jigsaw-${roundIndex}-${jigsawImageIndex}`}
              gridSize={roomSettings.jigsawGrid || 8}
              imageIndex={jigsawImageIndex}
              imageName={jigsawImageName}
              onProgress={onMyProgress}
              onComplete={onMyComplete}
            />
          )}
          {showIntro && (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem', fontWeight: 700 }}>
              Đang chuẩn bị Vòng {round.id}: {round.name}...
            </div>
          )}
        </section>

        {/* Right Column: LIVE TOP 15 */}
        <aside className="glass-panel sidebar-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 900, fontSize: '0.84rem', letterSpacing: '0.03em' }}>LIVE TOP 15</span>
            <span className="badge badge-cyan" style={{ fontSize: '0.66rem' }}>
              ĐANG THI ĐẤU...
            </span>
          </div>

          <div className="lb-list">
            {top15.map((p, idx) => {
              const isMe = p.id === myPlayerId || (!myPlayerId && !p.isBot);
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
                <span
                  style={{
                    flex: 1,
                    fontWeight: isMe ? 800 : 600,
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
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: p.status === 'done' ? '#34d399' : '#38bdf8',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  {p.status === 'done' && p.roundTime != null ? (
                    <>
                      <CheckCircle2 size={11} /> {p.roundTime.toFixed(1)}s
                    </>
                  ) : (
                    `${p.progress}%`
                  )}
                </span>
              </div>
              );
            })}
          </div>

          {isAdminPage && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ width: '100%', marginTop: 12, fontSize: '0.73rem' }}
              onClick={() => {
                sound.click();
                onMyComplete();
              }}
              title="Hoàn thành nhanh để xem màn chuyển vòng"
            >
              <SkipForward size={13} /> Hoàn thành nhanh (Host Test)
            </button>
          )}
        </aside>
      </main>

      {/* Round Info & Animated 3-2-1 Countdown Overlay */}
      {showIntro && (
        <RoundIntroOverlay
          key={`intro-${round.id}`}
          round={round}
          quota={stats.quota}
          onFinish={handleIntroFinish}
        />
      )}
    </div>
  );
}
