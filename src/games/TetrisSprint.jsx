import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft, ArrowRight, ArrowDown, RotateCw, ChevronsDown, Repeat } from 'lucide-react';
import { sound } from '../utils/sound';

const COLS = 10;
const ROWS = 20;
const CELL = 26;

const SHAPES = {
  I: { color: '#38bdf8', glow: '#0ea5e9', matrix: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
  O: { color: '#fbbf24', glow: '#f59e0b', matrix: [[1,1],[1,1]] },
  T: { color: '#c084fc', glow: '#9333ea', matrix: [[0,1,0],[1,1,1],[0,0,0]] },
  S: { color: '#4ade80', glow: '#16a34a', matrix: [[0,1,1],[1,1,0],[0,0,0]] },
  Z: { color: '#fb7185', glow: '#e11d48', matrix: [[1,1,0],[0,1,1],[0,0,0]] },
  J: { color: '#60a5fa', glow: '#2563eb', matrix: [[1,0,0],[1,1,1],[0,0,0]] },
  L: { color: '#ff8a3d', glow: '#ea580c', matrix: [[0,0,1],[1,1,1],[0,0,0]] },
};

const BAG_KEYS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

function createBag() {
  const b = [...BAG_KEYS];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function rotateMatrix(m) {
  const N = m.length;
  return Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => m[N - 1 - c][r])
  );
}

function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function MiniPiece({ type }) {
  if (!type) {
    return (
      <div style={{ height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: '0.72rem' }}>
        TRỐNG
      </div>
    );
  }
  const shape = SHAPES[type];
  const rows = shape.matrix.filter((r) => r.some(Boolean));
  const minC = Math.min(...rows.map((r) => r.findIndex(Boolean)));
  const maxC = Math.max(...rows.map((r) => r.lastIndexOf(1)));
  const trimmed = rows.map((r) => r.slice(minC, maxC + 1));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center', justifyContent: 'center', minHeight: 46 }}>
      {trimmed.map((row, r) => (
        <div key={r} style={{ display: 'flex', gap: 2 }}>
          {row.map((val, c) => (
            <div
              key={c}
              style={{
                width: 15,
                height: 15,
                borderRadius: 3,
                background: val ? shape.color : 'transparent',
                boxShadow: val ? `inset 0 2px 3px rgba(255,255,255,0.45), 0 0 8px ${shape.glow}` : 'none',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function TetrisSprint({ targetLines = 15, onProgress, onComplete }) {
  const canvasRef = useRef(null);
  const [hud, setHud] = useState({ lines: 0, hold: null, next: ['J', 'S', 'L'], topOutMsg: false });

  const stateRef = useRef({
    board: emptyBoard(),
    queue: [...createBag(), ...createBag()],
    piece: null,
    hold: null,
    canHold: true,
    lines: 0,
    particles: [],
    lastDrop: 0,
    finished: false,
  });

  const syncHud = useCallback(() => {
    const st = stateRef.current;
    setHud((h) => ({
      ...h,
      lines: st.lines,
      hold: st.hold,
      next: st.queue.slice(0, 3),
    }));
  }, []);

  const collides = (board, matrix, x, y) => {
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        const nx = x + c;
        const ny = y + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
    }
    return false;
  };

  const spawnPiece = useCallback(
    (forcedType = null) => {
      const st = stateRef.current;
      if (st.queue.length < 7) {
        st.queue.push(...createBag());
      }
      const type = forcedType || st.queue.shift();
      const shape = SHAPES[type];
      const matrix = shape.matrix.map((r) => [...r]);
      const x = Math.floor((COLS - matrix[0].length) / 2);
      const y = type === 'I' ? -1 : 0;

      if (collides(st.board, matrix, x, y)) {
        // Clear board gently on top-out so player can keep sprinting
        sound.error();
        st.board = emptyBoard();
        setHud((h) => ({ ...h, topOutMsg: true }));
        setTimeout(() => setHud((h) => ({ ...h, topOutMsg: false })), 1300);
      }

      st.piece = { type, matrix, x, y, color: shape.color, glow: shape.glow };
      syncHud();
    },
    [syncHud]
  );

  const lockPiece = useCallback(() => {
    const st = stateRef.current;
    const p = st.piece;
    if (!p) return;

    for (let r = 0; r < p.matrix.length; r++) {
      for (let c = 0; c < p.matrix[r].length; c++) {
        if (!p.matrix[r][c]) continue;
        const ny = p.y + r;
        const nx = p.x + c;
        if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
          st.board[ny][nx] = { color: p.color, glow: p.glow };
        }
      }
    }

    // Check cleared rows
    const clearedRows = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (st.board[r].every(Boolean)) {
        clearedRows.push(r);
      }
    }

    if (clearedRows.length > 0) {
      sound.lineClear(clearedRows.length);
      // Spawn vibrant confetti particles along cleared rows (like screenshot 6!)
      const palette = ['#ff6b1a', '#fbbf24', '#38bdf8', '#4ade80', '#f472b6', '#c084fc', '#ffffff'];
      for (const rowIdx of clearedRows) {
        for (let i = 0; i < 28; i++) {
          st.particles.push({
            x: Math.random() * COLS * CELL,
            y: rowIdx * CELL + Math.random() * CELL,
            vx: (Math.random() - 0.5) * 4.5,
            vy: -Math.random() * 4.2 - 0.8,
            r: 3 + Math.random() * 4.5,
            color: palette[Math.floor(Math.random() * palette.length)],
            life: 1,
          });
        }
      }

      const remaining = st.board.filter((_, idx) => !clearedRows.includes(idx));
      while (remaining.length < ROWS) {
        remaining.unshift(Array(COLS).fill(null));
      }
      st.board = remaining;
      st.lines += clearedRows.length;

      const pct = Math.min(100, Math.round((st.lines / targetLines) * 100));
      onProgress(pct);

      if (st.lines >= targetLines && !st.finished) {
        st.finished = true;
        sound.roundWin();
        setTimeout(() => onComplete(), 450);
      }
    }

    st.canHold = true;
    spawnPiece();
  }, [targetLines, onProgress, onComplete, spawnPiece]);

  const move = useCallback((dx, dy) => {
    const st = stateRef.current;
    if (!st.piece || st.finished) return false;
    if (!collides(st.board, st.piece.matrix, st.piece.x + dx, st.piece.y + dy)) {
      st.piece.x += dx;
      st.piece.y += dy;
      if (dx !== 0) sound.tetrisMove();
      return true;
    }
    return false;
  }, []);

  const rotate = useCallback(() => {
    const st = stateRef.current;
    if (!st.piece || st.finished) return;
    const rotated = rotateMatrix(st.piece.matrix);
    const kicks = [0, -1, 1, -2, 2];
    for (const k of kicks) {
      if (!collides(st.board, rotated, st.piece.x + k, st.piece.y)) {
        st.piece.matrix = rotated;
        st.piece.x += k;
        sound.tetrisRotate();
        return;
      }
    }
  }, []);

  const hardDrop = useCallback(() => {
    const st = stateRef.current;
    if (!st.piece || st.finished) return;
    while (!collides(st.board, st.piece.matrix, st.piece.x, st.piece.y + 1)) {
      st.piece.y += 1;
    }
    sound.tetrisDrop();
    lockPiece();
  }, [lockPiece]);

  const holdPiece = useCallback(() => {
    const st = stateRef.current;
    if (!st.piece || !st.canHold || st.finished) return;
    sound.click();
    const curType = st.piece.type;
    if (st.hold) {
      const swap = st.hold;
      st.hold = curType;
      spawnPiece(swap);
    } else {
      st.hold = curType;
      spawnPiece();
    }
    st.canHold = false;
    syncHud();
  }, [spawnPiece, syncHud]);

  // Initialize & Game Loop
  useEffect(() => {
    const st = stateRef.current;
    st.board = emptyBoard();
    st.queue = [...createBag(), ...createBag()];
    st.hold = null;
    st.canHold = true;
    st.lines = 0;
    st.particles = [];
    st.finished = false;
    spawnPiece();

    const onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') move(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') move(1, 0);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        if (!move(0, 1)) lockPiece();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'x' || e.key === 'X') {
        rotate();
      } else if (e.key === ' ' || e.code === 'Space') {
        hardDrop();
      } else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') {
        holdPiece();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    let rafId;
    const drawBlock = (ctx, x, y, color, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const px = x * CELL + 1.5;
      const py = y * CELL + 1.5;
      const s = CELL - 3;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(px, py, s, s, 4);
      ctx.fill();

      // Top glossy highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(px + 3, py + 2, s - 6, 4);

      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    };

    const render = (time) => {
      if (!st.finished) {
        const dropInterval = Math.max(220, 620 - st.lines * 12);
        if (time - st.lastDrop > dropInterval) {
          st.lastDrop = time;
          if (!move(0, 1)) {
            lockPiece();
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#060f23';
        ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

        // Subtle navy grid
        ctx.strokeStyle = 'rgba(110, 155, 225, 0.09)';
        ctx.lineWidth = 1;
        for (let c = 0; c <= COLS; c++) {
          ctx.beginPath();
          ctx.moveTo(c * CELL, 0);
          ctx.lineTo(c * CELL, ROWS * CELL);
          ctx.stroke();
        }
        for (let r = 0; r <= ROWS; r++) {
          ctx.beginPath();
          ctx.moveTo(0, r * CELL);
          ctx.lineTo(COLS * CELL, r * CELL);
          ctx.stroke();
        }

        // Settled blocks
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const cell = st.board[r][c];
            if (cell) drawBlock(ctx, c, r, cell.color);
          }
        }

        // Ghost & Active piece
        if (st.piece) {
          let ghostY = st.piece.y;
          while (!collides(st.board, st.piece.matrix, st.piece.x, ghostY + 1)) {
            ghostY++;
          }
          for (let r = 0; r < st.piece.matrix.length; r++) {
            for (let c = 0; c < st.piece.matrix[r].length; c++) {
              if (!st.piece.matrix[r][c]) continue;
              if (ghostY + r >= 0) {
                drawBlock(ctx, st.piece.x + c, ghostY + r, st.piece.color, 0.2);
              }
              if (st.piece.y + r >= 0) {
                drawBlock(ctx, st.piece.x + c, st.piece.y + r, st.piece.color, 1);
              }
            }
          }
        }

        // Line-clear celebration particles
        for (let i = st.particles.length - 1; i >= 0; i--) {
          const pt = st.particles[i];
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vy += 0.14;
          pt.life -= 0.025;
          if (pt.life <= 0) {
            st.particles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = pt.life;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [spawnPiece, move, rotate, hardDrop, holdPiece, lockPiece]);

  const gestureRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    startTime: 0,
    didMove: false,
    didSoftDrop: false,
  });

  const handleBoardPointerDown = (e) => {
    if (e.button && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    gestureRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      startTime: performance.now(),
      didMove: false,
      didSoftDrop: false,
    };
  };

  const handleBoardPointerMove = (e) => {
    const g = gestureRef.current;
    if (!g.active) return;

    const stepX = 26;
    const dx = e.clientX - g.lastX;
    if (Math.abs(dx) >= stepX) {
      const steps = Math.trunc(dx / stepX);
      const dir = steps > 0 ? 1 : -1;
      for (let i = 0; i < Math.abs(steps); i++) {
        move(dir, 0);
      }
      g.lastX += steps * stepX;
      g.didMove = true;
    }

    const stepY = 30;
    const dy = e.clientY - g.lastY;
    const totalDx = Math.abs(e.clientX - g.startX);
    if (dy >= stepY && totalDx < 45) {
      const dt = performance.now() - g.startTime;
      // Only soft-drop on slower drags; reserve quick downward flicks for Hard Drop on pointerUp
      if (dt > 130) {
        if (!move(0, 1)) lockPiece();
        g.lastY += stepY;
        g.didMove = true;
        g.didSoftDrop = true;
      }
    }
  };

  const handleBoardPointerUp = (e) => {
    const g = gestureRef.current;
    if (!g.active) return;
    g.active = false;

    const totalDx = e.clientX - g.startX;
    const totalDy = e.clientY - g.startY;
    const dt = performance.now() - g.startTime;

    // Quick downward flick -> Hard Drop
    if (totalDy >= 55 && Math.abs(totalDx) < 55 && dt < 280 && !g.didSoftDrop) {
      hardDrop();
      return;
    }

    // Swipe up -> Hold piece
    if (totalDy <= -48 && Math.abs(totalDx) < 48 && dt < 320 && !g.didMove) {
      holdPiece();
      return;
    }

    // Clean tap -> Rotate piece
    if (!g.didMove && Math.abs(totalDx) < 16 && Math.abs(totalDy) < 16 && dt < 300) {
      rotate();
    }
  };

  const handleBoardPointerCancel = () => {
    gestureRef.current.active = false;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'nowrap', justifyContent: 'center', maxWidth: '100%' }}>
        {/* Main 10x20 Neon Canvas with Direct Touch/Swipe Gestures */}
        <div
          onPointerDown={handleBoardPointerDown}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={handleBoardPointerUp}
          onPointerCancel={handleBoardPointerCancel}
          style={{
            position: 'relative',
            borderRadius: 12,
            padding: 4,
            background: 'linear-gradient(180deg, rgba(56,189,248,0.45), rgba(255,107,26,0.45))',
            boxShadow: '0 0 32px rgba(56, 189, 248, 0.22)',
            touchAction: 'none',
            userSelect: 'none',
            cursor: 'pointer',
          }}
        >
          <canvas
            ref={canvasRef}
            width={COLS * CELL}
            height={ROWS * CELL}
            style={{ display: 'block', borderRadius: 9 }}
          />
          {hud.topOutMsg && (
            <div
              style={{
                position: 'absolute',
                top: '42%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'rgba(244, 63, 94, 0.92)',
                padding: '8px 16px',
                borderRadius: 10,
                fontWeight: 800,
                fontSize: '0.82rem',
                whiteSpace: 'nowrap',
              }}
            >
              Đầy bảng — Làm mới lưới!
            </div>
          )}
        </div>

        {/* Right HUD: LINES / HOLD / NEXT */}
        <div style={{ width: 112, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              padding: '10px 10px',
              borderRadius: 12,
              background: 'rgba(7, 17, 38, 0.9)',
              border: '1.5px solid rgba(255, 138, 61, 0.45)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
              LINES
            </div>
            <div className="mono" style={{ fontSize: '1.2rem', fontWeight: 900, color: '#fff', marginTop: 2 }}>
              <span style={{ color: '#ff8a3d' }}>{hud.lines}</span> / {targetLines}
            </div>
            <div
              style={{
                marginTop: 6,
                height: 5,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.1)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, (hud.lines / targetLines) * 100)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #ff6b1a, #34d399)',
                  transition: 'width 0.2s ease',
                }}
              />
            </div>
          </div>

          <div
            onPointerDown={(e) => {
              e.preventDefault();
              holdPiece();
            }}
            style={{
              padding: '10px 8px',
              borderRadius: 12,
              background: 'rgba(7, 17, 38, 0.85)',
              border: '1px solid rgba(110, 155, 225, 0.24)',
              textAlign: 'center',
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
            title="Chạm hoặc nhấn C để giữ khối"
          >
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: 6 }}>
              HOLD (C)
            </div>
            <MiniPiece type={hud.hold} />
          </div>

          <div
            style={{
              padding: '10px 8px',
              borderRadius: 12,
              background: 'rgba(7, 17, 38, 0.85)',
              border: '1.5px solid rgba(56, 189, 248, 0.35)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#7dd3fc' }}>NEXT</div>
            {hud.next.map((t, i) => (
              <MiniPiece key={i} type={t} />
            ))}
          </div>
        </div>
      </div>

      {/* Direct Touch Gesture Hint (replaces bulky on-screen keyboard) */}
      <div
        style={{
          fontSize: '0.73rem',
          color: '#ffb067',
          background: 'rgba(8, 20, 44, 0.88)',
          border: '1px solid rgba(255, 138, 61, 0.35)',
          borderRadius: 999,
          padding: '6px 14px',
          textAlign: 'center',
          lineHeight: 1.4,
        }}
      >
        👆 <strong>Chạm:</strong> Xoay · <strong>Vuốt ←/→:</strong> Di chuyển · <strong>Vuốt ↓ nhanh:</strong> Thả cứng · <strong>Vuốt ↑:</strong> Hold
      </div>
    </div>
  );
}
