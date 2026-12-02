import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Undo2, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

const CAPACITY = 4;

const LIQUID_COLORS = {
  cyan: {
    name: 'Cyan',
    bg: 'linear-gradient(180deg, #38e8ff 0%, #0284c7 100%)',
    glow: 'rgba(56, 232, 255, 0.45)',
  },
  orange: {
    name: 'Cam Happy Vivu',
    bg: 'linear-gradient(180deg, #ff9642 0%, #ea580c 100%)',
    glow: 'rgba(255, 107, 26, 0.5)',
  },
  green: {
    name: 'Lục Bảo',
    bg: 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)',
    glow: 'rgba(34, 197, 94, 0.45)',
  },
  pink: {
    name: 'Hồng Neon',
    bg: 'linear-gradient(180deg, #f472b6 0%, #db2777 100%)',
    glow: 'rgba(236, 72, 153, 0.45)',
  },
  purple: {
    name: 'Tím Cyber',
    bg: 'linear-gradient(180deg, #c084fc 0%, #7c3aed 100%)',
    glow: 'rgba(168, 85, 247, 0.45)',
  },
  yellow: {
    name: 'Vàng Gold',
    bg: 'linear-gradient(180deg, #fde047 0%, #eab308 100%)',
    glow: 'rgba(250, 204, 21, 0.45)',
  },
};

const COLOR_KEYS = Object.keys(LIQUID_COLORS); // 6 colors -> 6 filled + 2 empty = 8 tubes

function isTubeComplete(tube) {
  return tube.length === CAPACITY && tube.every((c) => c === tube[0]);
}

function isAllSolved(tubes) {
  return tubes.every((t) => t.length === 0 || isTubeComplete(t));
}

function generateSolvableTubes() {
  // Build 6 colors x 4 layers = 24 segments, distribute into 6 tubes + 2 empty tubes
  // Ensure no tube starts complete and top colors are varied
  for (let attempt = 0; attempt < 40; attempt++) {
    const pool = [];
    for (const c of COLOR_KEYS) {
      for (let i = 0; i < CAPACITY; i++) pool.push(c);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tubes = [];
    for (let i = 0; i < 6; i++) {
      tubes.push(pool.slice(i * CAPACITY, (i + 1) * CAPACITY));
    }
    tubes.push([]);
    tubes.push([]);

    const anyComplete = tubes.some((t) => isTubeComplete(t));
    if (!anyComplete) return tubes;
  }
  return [
    ['cyan', 'orange', 'green', 'pink'],
    ['purple', 'yellow', 'cyan', 'orange'],
    ['green', 'pink', 'purple', 'yellow'],
    ['orange', 'green', 'yellow', 'cyan'],
    ['pink', 'purple', 'orange', 'green'],
    ['yellow', 'cyan', 'pink', 'purple'],
    [],
    [],
  ];
}

function cloneTubes(tubes) {
  return tubes.map((t) => [...t]);
}

export default function CyberLiquidTubes({ onProgress, onComplete, resetTrigger }) {
  const [initialTubes, setInitialTubes] = useState(() => generateSolvableTubes());
  const [tubes, setTubes] = useState(() => cloneTubes(initialTubes));
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState(0);
  const completedRef = useRef(false);

  // External reset from sidebar "Làm lại" button
  useEffect(() => {
    if (resetTrigger > 0) {
      setTubes(cloneTubes(initialTubes));
      setHistory([]);
      setSelected(null);
      setMoves(0);
      completedRef.current = false;
      onProgress(0);
    }
  }, [resetTrigger, initialTubes, onProgress]);

  const completedCount = tubes.filter(isTubeComplete).length;

  useEffect(() => {
    // Smooth progress metric: count homogeneous segments + completed tubes
    let score = 0;
    for (const t of tubes) {
      if (t.length === 0) continue;
      let run = 1;
      for (let i = 1; i < t.length; i++) {
        if (t[i] === t[0]) run++;
        else break;
      }
      score += run;
    }
    const pct = isAllSolved(tubes) ? 100 : Math.min(96, Math.round(((score - 6) / 18) * 100));
    onProgress(Math.max(0, pct));

    if (isAllSolved(tubes) && !completedRef.current) {
      completedRef.current = true;
      sound.roundWin();
      setTimeout(() => onComplete(), 520);
    }
  }, [tubes, onProgress, onComplete]);

  const handleTubeClick = (idx) => {
    if (completedRef.current) return;

    if (selected === null) {
      if (tubes[idx].length === 0) {
        sound.error();
        return;
      }
      sound.click();
      setSelected(idx);
      return;
    }

    if (selected === idx) {
      sound.click();
      setSelected(null);
      return;
    }

    // Attempt pour from selected -> idx
    const src = tubes[selected];
    const dst = tubes[idx];

    if (src.length === 0 || dst.length >= CAPACITY) {
      sound.error();
      setSelected(null);
      return;
    }

    const topColor = src[src.length - 1];
    if (dst.length > 0 && dst[dst.length - 1] !== topColor) {
      sound.error();
      setSelected(idx); // Switch selection to tapped tube
      return;
    }

    // Pour all contiguous top matching layers that fit
    const next = cloneTubes(tubes);
    const nextSrc = next[selected];
    const nextDst = next[idx];
    let poured = 0;

    while (
      nextSrc.length > 0 &&
      nextSrc[nextSrc.length - 1] === topColor &&
      nextDst.length < CAPACITY
    ) {
      nextDst.push(nextSrc.pop());
      poured++;
    }

    if (poured > 0) {
      setHistory((h) => [...h, cloneTubes(tubes)]);
      setTubes(next);
      setMoves((m) => m + 1);
      setSelected(null);
      if (isTubeComplete(nextDst)) {
        sound.tubeComplete();
      } else {
        sound.pour();
      }
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    sound.click();
    const prev = history[history.length - 1];
    setTubes(prev);
    setHistory((h) => h.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
    setSelected(null);
  };

  const handleReset = () => {
    sound.click();
    setTubes(cloneTubes(initialTubes));
    setHistory([]);
    setSelected(null);
    setMoves(0);
  };

  const handleNewPuzzle = () => {
    sound.click();
    const fresh = generateSolvableTubes();
    setInitialTubes(fresh);
    setTubes(cloneTubes(fresh));
    setHistory([]);
    setSelected(null);
    setMoves(0);
  };

  const renderTube = (tube, idx) => {
    const isSel = selected === idx;
    const done = isTubeComplete(tube);

    return (
      <div
        key={idx}
        className={`tube-wrapper ${isSel ? 'selected' : ''} ${done ? 'completed' : ''}`}
        onClick={() => handleTubeClick(idx)}
      >
        <div
          style={{
            height: 20,
            marginBottom: 4,
            fontSize: '0.7rem',
            fontWeight: 800,
            color: done ? '#34d399' : isSel ? '#ff8a3d' : 'transparent',
            display: 'flex',
            alignItems: 'center',
            gap: 3,
          }}
        >
          {done ? (
            <>
              <Sparkles size={12} /> XONG
            </>
          ) : isSel ? (
            '▼'
          ) : (
            '.'
          )}
        </div>
        <div className="tube-rim" />
        <div className="tube-body">
          {tube.map((colorKey, layerIdx) => {
            const c = LIQUID_COLORS[colorKey];
            return (
              <div
                key={layerIdx}
                className="liquid-seg"
                style={{
                  background: c.bg,
                  boxShadow: `0 0 12px ${c.glow}`,
                }}
              />
            );
          })}
        </div>
        <div className="tube-base" />
      </div>
    );
  };

  return (
    <div className="tubes-stage">
      {/* Row 1: Tubes 0..3 */}
      <div className="tubes-row">{tubes.slice(0, 4).map((t, i) => renderTube(t, i))}</div>

      {/* Row 2: Tubes 4..7 */}
      <div className="tubes-row">{tubes.slice(4, 8).map((t, i) => renderTube(t, i + 4))}</div>

      {/* Controls & Status Bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          marginTop: 8,
        }}
      >
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-navy btn-sm"
            disabled={history.length === 0}
            onClick={handleUndo}
          >
            <Undo2 size={14} /> Hoàn tác
          </button>
          <button type="button" className="btn btn-navy btn-sm" onClick={handleReset}>
            <RotateCcw size={14} /> Làm lại từ đầu
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleNewPuzzle}>
            Đổi bộ ống mới
          </button>
        </div>

        <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Bước: <strong style={{ color: '#ffb067' }}>{moves}</strong> • Tối ưu: ~20 • Lõi hoàn thành:{' '}
          <strong style={{ color: '#34d399' }}>{completedCount}/6</strong>
        </div>
      </div>
    </div>
  );
}
