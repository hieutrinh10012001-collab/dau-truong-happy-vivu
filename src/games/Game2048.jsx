import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { sound } from '../utils/sound';

const TILE_STYLES = {
  2: { bg: '#1e293b', color: '#e2e8f0', border: 'rgba(148, 163, 184, 0.35)' },
  4: { bg: '#283852', color: '#f8fafc', border: 'rgba(148, 163, 184, 0.45)' },
  8: { bg: 'linear-gradient(135deg, #fb923c, #ea580c)', color: '#fff', border: 'rgba(255, 165, 90, 0.7)' },
  16: { bg: 'linear-gradient(135deg, #f97316, #c2410c)', color: '#fff', border: 'rgba(255, 145, 70, 0.8)' },
  32: { bg: 'linear-gradient(135deg, #fb7185, #e11d48)', color: '#fff', border: 'rgba(251, 113, 133, 0.8)' },
  64: { bg: 'linear-gradient(135deg, #f43f5e, #be123c)', color: '#fff', border: 'rgba(244, 63, 94, 0.9)' },
  128: { bg: 'linear-gradient(135deg, #fbbf24, #d97706)', color: '#0f172a', border: 'rgba(253, 224, 71, 0.85)', glow: '0 0 18px rgba(251, 191, 36, 0.45)' },
  256: { bg: 'linear-gradient(135deg, #facc15, #ca8a04)', color: '#0f172a', border: 'rgba(254, 240, 138, 0.9)', glow: '0 0 22px rgba(250, 204, 21, 0.55)' },
  512: { bg: 'linear-gradient(135deg, #38bdf8, #0284c7)', color: '#fff', border: 'rgba(125, 211, 252, 0.9)', glow: '0 0 24px rgba(56, 189, 248, 0.55)' },
  1024: { bg: 'linear-gradient(135deg, #a855f7, #6d28d9)', color: '#fff', border: 'rgba(216, 180, 254, 0.9)', glow: '0 0 26px rgba(168, 85, 247, 0.6)' },
  2048: { bg: 'linear-gradient(135deg, #fef08a, #ff6b1a)', color: '#0f172a', border: '#fef08a', glow: '0 0 32px rgba(255, 138, 61, 0.85)' },
};

function createEmptyGrid(size) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

function spawnTile(grid) {
  const empty = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid.length; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return { grid, spawned: null };
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = grid.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return { grid: next, spawned: `${r}-${c}` };
}

function initBoard(size) {
  let g = createEmptyGrid(size);
  g = spawnTile(g).grid;
  g = spawnTile(g).grid;
  return g;
}

function slideLine(line) {
  const nonZero = line.filter((v) => v !== 0);
  const result = [];
  let gained = 0;
  const mergedIndices = [];

  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      result.push(val);
      gained += val;
      mergedIndices.push(result.length - 1);
      i++;
    } else {
      result.push(nonZero[i]);
    }
  }
  while (result.length < line.length) result.push(0);
  return { result, gained, mergedIndices };
}

function moveGrid(grid, dir) {
  const n = grid.length;
  const next = createEmptyGrid(n);
  let moved = false;
  let gained = 0;
  const mergedCells = new Set();

  for (let i = 0; i < n; i++) {
    let line = [];
    for (let j = 0; j < n; j++) {
      if (dir === 'left') line.push(grid[i][j]);
      else if (dir === 'right') line.push(grid[i][n - 1 - j]);
      else if (dir === 'up') line.push(grid[j][i]);
      else line.push(grid[n - 1 - j][i]);
    }

    const { result, gained: lineGain, mergedIndices } = slideLine(line);
    gained += lineGain;

    for (let j = 0; j < n; j++) {
      if (result[j] !== line[j]) moved = true;
      let r = i;
      let c = j;
      if (dir === 'right') { r = i; c = n - 1 - j; }
      else if (dir === 'up') { r = j; c = i; }
      else if (dir === 'down') { r = n - 1 - j; c = i; }
      next[r][c] = result[j];
      if (mergedIndices.includes(j)) mergedCells.add(`${r}-${c}`);
    }
  }

  return { next, moved, gained, mergedCells };
}

function hasAnyMove(grid) {
  const n = grid.length;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = grid[r][c];
      if (v === 0) return true;
      if (r + 1 < n && grid[r + 1][c] === v) return true;
      if (c + 1 < n && grid[r][c + 1] === v) return true;
    }
  }
  return false;
}

function getMaxTile(grid) {
  let m = 0;
  for (const row of grid) {
    for (const v of row) {
      if (v > m) m = v;
    }
  }
  return m;
}

export default function Game2048({ targetTile = 2048, gridSize = 4, onProgress, onComplete }) {
  const size = gridSize === 5 ? 5 : 4;
  const [grid, setGrid] = useState(() => initBoard(size));
  const [score, setScore] = useState(0);
  const [maxTile, setMaxTile] = useState(() => getMaxTile(grid));
  const [spawnedKey, setSpawnedKey] = useState(null);
  const [mergedKeys, setMergedKeys] = useState(() => new Set());
  const [stuckNotice, setStuckNotice] = useState(false);

  const finishedRef = useRef(false);
  const swipeRef = useRef({ active: false, x: 0, y: 0 });

  const resetGame = useCallback(() => {
    sound.click();
    const fresh = initBoard(size);
    setGrid(fresh);
    setScore(0);
    setMaxTile(getMaxTile(fresh));
    setSpawnedKey(null);
    setMergedKeys(new Set());
    setStuckNotice(false);
  }, [size]);

  const applyMove = useCallback(
    (dir) => {
      if (finishedRef.current) return;
      setGrid((prev) => {
        const { next, moved, gained, mergedCells } = moveGrid(prev, dir);
        if (!moved) return prev;

        const { grid: withSpawn, spawned } = spawnTile(next);
        const newMax = getMaxTile(withSpawn);

        if (gained > 0) sound.snap();
        else sound.click();

        setScore((s) => s + gained);
        setMaxTile(newMax);
        setSpawnedKey(spawned);
        setMergedKeys(mergedCells);

        const pct =
          newMax >= targetTile
            ? 100
            : Math.min(98, Math.max(4, Math.round((Math.log2(Math.max(2, newMax)) / Math.log2(targetTile)) * 100)));
        onProgress?.(pct);

        if (newMax >= targetTile && !finishedRef.current) {
          finishedRef.current = true;
          sound.roundClear();
          setTimeout(() => onComplete?.(), 350);
        } else if (!hasAnyMove(withSpawn)) {
          setStuckNotice(true);
          sound.error();
          setTimeout(() => {
            if (!finishedRef.current) {
              const fresh = initBoard(size);
              setGrid(fresh);
              setMaxTile(getMaxTile(fresh));
              setStuckNotice(false);
            }
          }, 1200);
        }

        return withSpawn;
      });
    },
    [targetTile, size, onProgress, onComplete]
  );

  // Desktop keyboard controls
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') applyMove('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') applyMove('right');
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') applyMove('up');
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') applyMove('down');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyMove]);

  // Direct mobile touch/swipe controls
  const handlePointerDown = (e) => {
    if (e.button && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    swipeRef.current = { active: true, x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e) => {
    const s = swipeRef.current;
    if (!s.active) return;
    s.active = false;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const threshold = 24;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      applyMove(dx > 0 ? 'right' : 'left');
    } else {
      applyMove(dy > 0 ? 'down' : 'up');
    }
  };

  const handlePointerCancel = () => {
    swipeRef.current.active = false;
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      {/* Top HUD */}
      <div
        style={{
          width: 'min(100%, 420px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
          padding: '8px 12px',
          borderRadius: 12,
          background: 'rgba(8, 20, 44, 0.92)',
          border: '1.5px solid rgba(255, 118, 36, 0.48)',
        }}
      >
        <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: '0.9rem', color: '#fde047' }}>
          <Trophy size={15} color="#ff8a3d" />
          <span>{maxTile}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>/ {targetTile}</span>
        </div>

        <div className="mono" style={{ fontSize: '0.84rem', fontWeight: 800, color: '#ff9c59' }}>
          Điểm: {score}
        </div>

        <button type="button" className="btn btn-navy btn-sm" style={{ padding: '4px 10px' }} onClick={resetGame}>
          <RotateCcw size={13} /> Chơi lại
        </button>
      </div>

      {/* 2048 Interactive Board */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          position: 'relative',
          width: 'min(100%, 420px)',
          aspectRatio: '1 / 1',
          padding: size === 5 ? 8 : 10,
          borderRadius: 16,
          background: 'rgba(6, 15, 34, 0.94)',
          border: '2px solid rgba(255, 118, 36, 0.55)',
          boxShadow: '0 0 32px rgba(255, 107, 26, 0.18), inset 0 0 24px rgba(0, 0, 0, 0.45)',
          display: 'grid',
          gridTemplateColumns: `repeat(${size}, 1fr)`,
          gridTemplateRows: `repeat(${size}, 1fr)`,
          gap: size === 5 ? 6 : 9,
          touchAction: 'none',
          userSelect: 'none',
          cursor: 'grab',
        }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => {
            const key = `${r}-${c}`;
            const st = TILE_STYLES[val] || TILE_STYLES[2048];
            const isMerged = mergedKeys.has(key);
            const isSpawned = spawnedKey === key;
            const fontSize =
              val >= 1024
                ? size === 5
                  ? 'clamp(0.85rem, 3vw, 1.15rem)'
                  : 'clamp(1.05rem, 3.8vw, 1.45rem)'
                : val >= 128
                ? size === 5
                  ? 'clamp(1rem, 3.5vw, 1.35rem)'
                  : 'clamp(1.25rem, 4.4vw, 1.75rem)'
                : size === 5
                ? 'clamp(1.1rem, 4vw, 1.5rem)'
                : 'clamp(1.4rem, 5vw, 2rem)';

            return (
              <div
                key={key}
                className="mono"
                style={{
                  borderRadius: size === 5 ? 9 : 11,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  fontSize,
                  background: val ? st.bg : 'rgba(20, 38, 72, 0.48)',
                  color: val ? st.color : 'transparent',
                  border: val ? `1.5px solid ${st.border}` : '1px solid rgba(110, 155, 225, 0.14)',
                  boxShadow: val && st.glow ? st.glow : 'none',
                  transform: isMerged ? 'scale(1.07)' : isSpawned ? 'scale(0.95)' : 'scale(1)',
                  transition: 'transform 0.14s ease, background 0.15s ease',
                }}
              >
                {val || ''}
              </div>
            );
          })
        )}

        {stuckNotice && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 14,
              background: 'rgba(6, 15, 34, 0.82)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              color: '#fda4af',
              fontSize: '1rem',
            }}
          >
            Hết nước đi — Đang làm mới ván!
          </div>
        )}
      </div>

      {/* Gesture & Keyboard Hint */}
      <div
        style={{
          fontSize: '0.73rem',
          color: '#ffb067',
          background: 'rgba(8, 20, 44, 0.88)',
          border: '1px solid rgba(255, 138, 61, 0.35)',
          borderRadius: 999,
          padding: '6px 14px',
          textAlign: 'center',
        }}
      >
        👆 <strong>Điện thoại:</strong> Vuốt ← ↑ → ↓ trực tiếp · ⌨️ <strong>Máy tính:</strong> Phím mũi tên / WASD
      </div>
    </div>
  );
}
