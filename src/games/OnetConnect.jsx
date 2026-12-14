import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Shuffle, Lightbulb } from 'lucide-react';
import { sound } from '../utils/sound';

const ONET_SIZES = {
  '8x6': { cols: 8, rows: 6 },
  '10x7': { cols: 10, rows: 7 },
  '12x8': { cols: 12, rows: 8 },
};

const ICON_SET = [
  { id: 1, glyph: '🍇', bg: 'rgba(147, 51, 234, 0.22)', border: '#a855f7' },
  { id: 2, glyph: '🔥', bg: 'rgba(234, 88, 12, 0.24)', border: '#ff6b1a' },
  { id: 3, glyph: '⚡', bg: 'rgba(234, 179, 8, 0.22)', border: '#facc15' },
  { id: 4, glyph: '💧', bg: 'rgba(14, 165, 233, 0.22)', border: '#38bdf8' },
  { id: 5, glyph: '❄️', bg: 'rgba(56, 189, 248, 0.22)', border: '#7dd3fc' },
  { id: 6, glyph: '🦋', bg: 'rgba(236, 72, 153, 0.22)', border: '#f472b6' },
  { id: 7, glyph: '🔮', bg: 'rgba(139, 92, 246, 0.24)', border: '#c084fc' },
  { id: 8, glyph: '🦊', bg: 'rgba(249, 115, 22, 0.24)', border: '#fb923c' },
  { id: 9, glyph: '⚔️', bg: 'rgba(148, 163, 184, 0.22)', border: '#cbd5e1' },
  { id: 10, glyph: '🍀', bg: 'rgba(34, 197, 94, 0.22)', border: '#4ade80' },
  { id: 11, glyph: '💎', bg: 'rgba(6, 182, 212, 0.24)', border: '#22d3ee' },
  { id: 12, glyph: '🌸', bg: 'rgba(244, 114, 182, 0.22)', border: '#f9a8d4' },
  { id: 13, glyph: '⭐', bg: 'rgba(251, 191, 36, 0.24)', border: '#fbbf24' },
  { id: 14, glyph: '🎯', bg: 'rgba(244, 63, 94, 0.24)', border: '#fb7185' },
  { id: 15, glyph: '🌙', bg: 'rgba(250, 204, 21, 0.22)', border: '#fde047' },
  { id: 16, glyph: '🍊', bg: 'rgba(255, 107, 26, 0.26)', border: '#ff8a3d' },
  { id: 17, glyph: '🍒', bg: 'rgba(225, 29, 72, 0.24)', border: '#fb7185' },
  { id: 18, glyph: '🐍', bg: 'rgba(16, 185, 129, 0.24)', border: '#34d399' },
  { id: 19, glyph: '👑', bg: 'rgba(245, 158, 11, 0.24)', border: '#fbbf24' },
  { id: 20, glyph: '🍉', bg: 'rgba(239, 68, 68, 0.22)', border: '#f87171' },
];

// Find a valid Onet/Pikachu path with <= 2 turns (<= 3 straight segments) on a padded grid
function findOnetPath(board, rows, cols, p1, p2) {
  if (p1.r === p2.r && p1.c === p2.c) return null;
  if (board[p1.r][p1.c] === null || board[p1.r][p1.c] !== board[p2.r][p2.c]) return null;

  const R = rows + 2;
  const C = cols + 2;
  const sr = p1.r + 1;
  const sc = p1.c + 1;
  const tr = p2.r + 1;
  const tc = p2.c + 1;

  const isEmpty = (pr, pc) => {
    if (pr === tr && pc === tc) return true;
    if (pr === 0 || pr === R - 1 || pc === 0 || pc === C - 1) return true;
    return board[pr - 1][pc - 1] === null;
  };

  // BFS state: (r, c, dir, turns)
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  // minTurns[r][c][dir]
  const best = Array.from({ length: R }, () =>
    Array.from({ length: C }, () => [99, 99, 99, 99])
  );
  const queue = [];

  for (let d = 0; d < 4; d++) {
    best[sr][sc][d] = 0;
    queue.push({ r: sr, c: sc, d, turns: 0, path: [[sr, sc]] });
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (let nd = 0; nd < 4; nd++) {
      const nTurns = cur.d === nd ? cur.turns : cur.turns + 1;
      if (nTurns > 2) continue;
      let nr = cur.r + dirs[nd][0];
      let nc = cur.c + dirs[nd][1];

      while (nr >= 0 && nr < R && nc >= 0 && nc < C && isEmpty(nr, nc)) {
        if (nr === tr && nc === tc) {
          return [...cur.path, [nr, nc]];
        }
        if (nTurns < best[nr][nc][nd]) {
          best[nr][nc][nd] = nTurns;
          queue.push({ r: nr, c: nc, d: nd, turns: nTurns, path: [...cur.path, [nr, nc]] });
        }
        nr += dirs[nd][0];
        nc += dirs[nd][1];
      }
    }
  }
  return null;
}

function findAnyPair(board, rows, cols) {
  const byType = {};
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = board[r][c];
      if (val !== null) {
        if (!byType[val]) byType[val] = [];
        byType[val].push({ r, c });
      }
    }
  }
  for (const list of Object.values(byType)) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const path = findOnetPath(board, rows, cols, list[i], list[j]);
        if (path) return { p1: list[i], p2: list[j], path };
      }
    }
  }
  return null;
}

function applyGravityDown(board, rows, cols) {
  const next = Array.from({ length: rows }, () => Array(cols).fill(null));
  for (let c = 0; c < cols; c++) {
    let writeR = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      if (board[r][c] !== null) {
        next[writeR--][c] = board[r][c];
      }
    }
  }
  return next;
}

function shuffleRemainingTiles(board, rows, cols) {
  const vals = [];
  const coords = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c] !== null) {
        vals.push(board[r][c]);
        coords.push([r, c]);
      }
    }
  }
  for (let att = 0; att < 15; att++) {
    for (let i = vals.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [vals[i], vals[j]] = [vals[j], vals[i]];
    }
    const next = Array.from({ length: rows }, () => Array(cols).fill(null));
    coords.forEach(([r, c], idx) => {
      next[r][c] = vals[idx];
    });
    if (vals.length === 0 || findAnyPair(next, rows, cols)) return next;
  }
  return board;
}

function createInitialBoard(rows, cols) {
  const totalPairs = (rows * cols) / 2;
  const pool = [];
  for (let i = 0; i < totalPairs; i++) {
    const iconIdx = i % ICON_SET.length;
    pool.push(iconIdx, iconIdx);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const board = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => pool[r * cols + c])
  );
  return findAnyPair(board, rows, cols) ? board : shuffleRemainingTiles(board, rows, cols);
}

export default function OnetConnect({
  sizeKey = '12x8',
  gravity = true,
  onProgress,
  onComplete,
}) {
  const { cols, rows } = ONET_SIZES[sizeKey] || ONET_SIZES['12x8'];
  const totalPairs = (cols * rows) / 2;

  const [board, setBoard] = useState(() => createInitialBoard(rows, cols));
  const [selected, setSelected] = useState(null);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [shuffles, setShuffles] = useState(0);
  const [activePath, setActivePath] = useState(null);
  const [hintPair, setHintPair] = useState(null);

  const completedRef = useRef(false);
  const lockRef = useRef(false);

  useEffect(() => {
    setBoard(createInitialBoard(rows, cols));
    setSelected(null);
    setMatchedPairs(0);
    setShuffles(0);
    setActivePath(null);
    setHintPair(null);
    completedRef.current = false;
    lockRef.current = false;
    onProgress(0);
  }, [rows, cols, gravity, onProgress]);

  const handleManualShuffle = useCallback(() => {
    if (lockRef.current || completedRef.current) return;
    sound.click();
    setBoard((prev) => shuffleRemainingTiles(prev, rows, cols));
    setShuffles((s) => s + 1);
    setSelected(null);
    setHintPair(null);
  }, [rows, cols]);

  const handleHint = useCallback(() => {
    if (lockRef.current || completedRef.current) return;
    const found = findAnyPair(board, rows, cols);
    if (found) {
      sound.click();
      setHintPair([`${found.p1.r},${found.p1.c}`, `${found.p2.r},${found.p2.c}`]);
      setTimeout(() => setHintPair(null), 1500);
    } else {
      handleManualShuffle();
    }
  }, [board, rows, cols, handleManualShuffle]);

  const handleTileClick = (r, c) => {
    if (lockRef.current || completedRef.current) return;
    if (board[r][c] === null) return;

    if (!selected) {
      sound.click();
      setSelected({ r, c });
      return;
    }

    if (selected.r === r && selected.c === c) {
      sound.click();
      setSelected(null);
      return;
    }

    if (board[selected.r][selected.c] !== board[r][c]) {
      sound.click();
      setSelected({ r, c });
      return;
    }

    const path = findOnetPath(board, rows, cols, selected, { r, c });
    if (!path) {
      sound.error();
      setSelected({ r, c });
      return;
    }

    // Valid match!
    lockRef.current = true;
    sound.match();
    setActivePath(path);
    setHintPair(null);
    const p1 = selected;
    setSelected(null);

    setTimeout(() => {
      let next = board.map((row) => [...row]);
      next[p1.r][p1.c] = null;
      next[r][c] = null;

      if (gravity) {
        next = applyGravityDown(next, rows, cols);
      }

      const nextMatched = matchedPairs + 1;
      setMatchedPairs(nextMatched);

      // Auto-shuffle if deadlocked with tiles remaining
      if (nextMatched < totalPairs && !findAnyPair(next, rows, cols)) {
        next = shuffleRemainingTiles(next, rows, cols);
        setShuffles((s) => s + 1);
      }

      setBoard(next);
      setActivePath(null);
      lockRef.current = false;

      const pct = Math.min(100, Math.round((nextMatched / totalPairs) * 100));
      onProgress(pct);

      if (nextMatched >= totalPairs && !completedRef.current) {
        completedRef.current = true;
        sound.roundWin();
        setTimeout(() => onComplete(), 450);
      }
    }, 210);
  };

  // Convert padded SVG coords into viewBox percentages
  const padCols = cols + 2;
  const padRows = rows + 2;
  const polyPoints = activePath
    ? activePath.map(([pr, pc]) => `${((pc + 0.5) / padCols) * 100},${((pr + 0.5) / padRows) * 100}`).join(' ')
    : '';

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      {/* Top Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: 740,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          borderRadius: 12,
          background: 'rgba(8, 20, 44, 0.9)',
          border: '1px solid rgba(255, 138, 61, 0.35)',
          fontSize: '0.8rem',
          fontWeight: 800,
        }}
      >
        <span className="mono" style={{ color: '#ffb067' }}>
          ⚡ Cặp: <strong style={{ color: '#fff' }}>{matchedPairs}</strong>/{totalPairs}
        </span>
        <span className="mono" style={{ color: 'var(--text-secondary)' }}>
          Đảo: {shuffles}
        </span>
        <span style={{ fontSize: '0.76rem', color: '#38bdf8' }}>
          Chế độ: {gravity ? 'Rơi xuống' : 'Cố định'}
        </span>
      </div>

      {/* Padded Container so outer connecting lines draw neatly around border */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 740,
          padding: `${100 / (padRows * 1.4)}% ${100 / (padCols * 1.4)}%`,
          borderRadius: 16,
          background: 'rgba(7, 17, 38, 0.95)',
          border: '2px solid rgba(255, 138, 61, 0.45)',
          boxShadow: '0 0 32px rgba(255, 107, 26, 0.14)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: cols >= 12 ? 4 : 6,
          }}
        >
          {board.map((row, r) =>
            row.map((iconIdx, c) => {
              const key = `${r},${c}`;
              const isSel = selected && selected.r === r && selected.c === c;
              const isHint = hintPair?.includes(key);
              const icon = iconIdx !== null ? ICON_SET[iconIdx] : null;

              return (
                <div
                  key={key}
                  onClick={() => handleTileClick(r, c)}
                  style={{
                    aspectRatio: '1 / 1',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: cols >= 12 ? 'clamp(1rem, 2.2vw, 1.45rem)' : 'clamp(1.2rem, 2.6vw, 1.7rem)',
                    background: icon
                      ? isSel
                        ? 'rgba(255, 107, 26, 0.42)'
                        : icon.bg
                      : 'transparent',
                    border: icon
                      ? isSel
                        ? '2px solid #ff8a3d'
                        : isHint
                        ? '2px solid #fde047'
                        : `1.5px solid ${icon.border}66`
                      : '1px solid transparent',
                    boxShadow: isSel
                      ? '0 0 16px rgba(255, 107, 26, 0.7)'
                      : isHint
                      ? '0 0 16px rgba(250, 204, 21, 0.8)'
                      : 'none',
                    cursor: icon ? 'pointer' : 'default',
                    transform: isSel ? 'scale(1.07)' : 'scale(1)',
                    transition: 'transform 0.12s ease, box-shadow 0.14s ease',
                    userSelect: 'none',
                  }}
                >
                  {icon?.glyph}
                </div>
              );
            })
          )}
        </div>

        {/* Neon Connecting Polyline Overlay */}
        {activePath && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          >
            <polyline
              points={polyPoints}
              fill="none"
              stroke="#ff8a3d"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 0 4px #ffb067)' }}
            />
            <polyline
              points={polyPoints}
              fill="none"
              stroke="#ffffff"
              strokeWidth="0.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      {/* Bottom Utilities */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" className="btn btn-orange btn-sm" onClick={handleHint}>
          <Lightbulb size={14} /> Gợi ý cặp nối
        </button>
        <button type="button" className="btn btn-navy btn-sm" onClick={handleManualShuffle}>
          <Shuffle size={14} /> Đảo lại bảng
        </button>
      </div>
    </div>
  );
}
