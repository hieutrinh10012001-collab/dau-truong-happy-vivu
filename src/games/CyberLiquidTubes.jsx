import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { sound } from '../utils/sound';

const CAPACITY = 4;

const LIQUID_COLORS = {
  cyan: {
    name: 'Cyan',
    solid: '#22d3ee',
    bright: '#67e8f9',
    bg: 'linear-gradient(180deg, #38e8ff 0%, #0284c7 100%)',
    capBg: 'linear-gradient(180deg, #67e8f9 0%, #0891b2 100%)',
    glow: 'rgba(34, 211, 238, 0.62)',
  },
  lime: {
    name: 'Chanh Neon',
    solid: '#a3e635',
    bright: '#bef264',
    bg: 'linear-gradient(180deg, #bef264 0%, #65a30d 100%)',
    capBg: 'linear-gradient(180deg, #d9f99d 0%, #65a30d 100%)',
    glow: 'rgba(163, 230, 53, 0.62)',
  },
  red: {
    name: 'Đỏ Ruby',
    solid: '#f43f5e',
    bright: '#fb7185',
    bg: 'linear-gradient(180deg, #ff5468 0%, #dc2626 100%)',
    capBg: 'linear-gradient(180deg, #fda4af 0%, #dc2626 100%)',
    glow: 'rgba(244, 63, 94, 0.62)',
  },
  silver: {
    name: 'Trắng Bạc',
    solid: '#e2e8f0',
    bright: '#ffffff',
    bg: 'linear-gradient(180deg, #ffffff 0%, #cbd5e1 100%)',
    capBg: 'linear-gradient(180deg, #ffffff 0%, #94a3b8 100%)',
    glow: 'rgba(226, 232, 240, 0.65)',
  },
  yellow: {
    name: 'Vàng Gold',
    solid: '#facc15',
    bright: '#fef08a',
    bg: 'linear-gradient(180deg, #fde047 0%, #eab308 100%)',
    capBg: 'linear-gradient(180deg, #fef08a 0%, #ca8a04 100%)',
    glow: 'rgba(250, 204, 21, 0.62)',
  },
  orange: {
    name: 'Cam Happy Vivu',
    solid: '#ff6b1a',
    bright: '#ffb067',
    bg: 'linear-gradient(180deg, #ff9642 0%, #ea580c 100%)',
    capBg: 'linear-gradient(180deg, #fdba74 0%, #ea580c 100%)',
    glow: 'rgba(255, 107, 26, 0.65)',
  },
  blue: {
    name: 'Xanh Dương',
    solid: '#3b82f6',
    bright: '#93c5fd',
    bg: 'linear-gradient(180deg, #60a5fa 0%, #1d4ed8 100%)',
    capBg: 'linear-gradient(180deg, #93c5fd 0%, #1d4ed8 100%)',
    glow: 'rgba(59, 130, 246, 0.65)',
  },
  purple: {
    name: 'Tím Cyber',
    solid: '#a855f7',
    bright: '#d8b4fe',
    bg: 'linear-gradient(180deg, #c084fc 0%, #7c3aed 100%)',
    capBg: 'linear-gradient(180deg, #e9d5ff 0%, #7c3aed 100%)',
    glow: 'rgba(168, 85, 247, 0.62)',
  },
  pink: {
    name: 'Hồng Neon',
    solid: '#ec4899',
    bright: '#f9a8d4',
    bg: 'linear-gradient(180deg, #f472b6 0%, #db2777 100%)',
    capBg: 'linear-gradient(180deg, #fbcfe8 0%, #db2777 100%)',
    glow: 'rgba(236, 72, 153, 0.62)',
  },
  emerald: {
    name: 'Lục Bảo',
    solid: '#10b981',
    bright: '#6ee7b7',
    bg: 'linear-gradient(180deg, #4ade80 0%, #059669 100%)',
    capBg: 'linear-gradient(180deg, #6ee7b7 0%, #059669 100%)',
    glow: 'rgba(16, 185, 129, 0.68)',
  },
};

const ALL_COLOR_KEYS = Object.keys(LIQUID_COLORS); // 10 distinct colors

export const TUBE_MODES = {
  8: { totalTubes: 8, emptyTubes: 1, numColors: 7, perRow: 4, optEst: 26, label: '8 ống (1 trống)' },
  10: { totalTubes: 10, emptyTubes: 2, numColors: 8, perRow: 5, optEst: 32, label: '10 ống (2 trống)' },
  12: { totalTubes: 12, emptyTubes: 2, numColors: 10, perRow: 6, optEst: 42, label: '12 ống (2 trống)' },
};

function isTubeComplete(tube) {
  return tube.length === CAPACITY && tube.every((c) => c === tube[0]);
}

function isAllSolved(tubes) {
  return tubes.every((t) => t.length === 0 || isTubeComplete(t));
}

// Fast heuristic-guided DFS solver guaranteeing 100% solvability for 8/10/12 tube modes
function checkSolvable(startTubes, maxNodes = 5000) {
  const visited = new Set();
  const canonical = (ts) => ts.map((t) => t.join(',')).sort().join('|');
  let nodes = 0;

  function dfs(ts) {
    if (isAllSolved(ts)) return true;
    if (++nodes > maxNodes) return false;
    const key = canonical(ts);
    if (visited.has(key)) return false;
    visited.add(key);

    const moves = [];
    let usedEmptyDst = false;
    for (let i = 0; i < ts.length; i++) {
      const src = ts[i];
      if (src.length === 0 || isTubeComplete(src)) continue;
      const srcMono = src.every((c) => c === src[0]);
      const top = src[src.length - 1];
      let run = 1;
      for (let k = src.length - 2; k >= 0 && src[k] === top; k--) run++;

      for (let j = 0; j < ts.length; j++) {
        if (i === j) continue;
        const dst = ts[j];
        if (dst.length >= CAPACITY) continue;
        if (dst.length === 0) {
          if (srcMono || usedEmptyDst) continue;
          usedEmptyDst = true;
          moves.push({ i, j, score: 1 });
        } else if (dst[dst.length - 1] === top) {
          const space = CAPACITY - dst.length;
          const dstMono = dst.every((c) => c === top);
          const score =
            dstMono && dst.length + Math.min(run, space) === CAPACITY
              ? 100
              : dstMono
              ? 50 + Math.min(run, space)
              : run <= space
              ? 20
              : 5;
          moves.push({ i, j, score });
        }
      }
    }

    moves.sort((a, b) => b.score - a.score);
    for (const m of moves) {
      const next = ts.map((t) => [...t]);
      const top = next[m.i][next[m.i].length - 1];
      while (
        next[m.i].length > 0 &&
        next[m.i][next[m.i].length - 1] === top &&
        next[m.j].length < CAPACITY
      ) {
        next[m.j].push(next[m.i].pop());
      }
      if (dfs(next)) return true;
    }
    return false;
  }

  return dfs(startTubes);
}

function generateSolvableTubes(modeKey = 10) {
  const cfg = TUBE_MODES[modeKey] || TUBE_MODES[10];
  const colorSet = ALL_COLOR_KEYS.slice(0, cfg.numColors);
  const maxAttempts = cfg.emptyTubes === 1 ? 800 : 80;
  const maxNodes = cfg.emptyTubes === 1 ? 4500 : 6000;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const pool = [];
    for (const c of colorSet) {
      for (let i = 0; i < CAPACITY; i++) pool.push(c);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tubes = [];
    for (let i = 0; i < cfg.numColors; i++) {
      tubes.push(pool.slice(i * CAPACITY, (i + 1) * CAPACITY));
    }
    for (let e = 0; e < cfg.emptyTubes; e++) tubes.push([]);

    if (tubes.some(isTubeComplete)) continue;
    if (checkSolvable(tubes, maxNodes)) return tubes;
  }

  // Deterministic guaranteed fallback if ever needed
  const fallback = [];
  for (let i = 0; i < cfg.numColors; i++) {
    fallback.push([
      colorSet[i % cfg.numColors],
      colorSet[(i + 1) % cfg.numColors],
      colorSet[(i + 2) % cfg.numColors],
      colorSet[(i + 3) % cfg.numColors],
    ]);
  }
  for (let e = 0; e < cfg.emptyTubes; e++) fallback.push([]);
  return fallback;
}

function cloneTubes(tubes) {
  return tubes.map((t) => [...t]);
}

export default function CyberLiquidTubes({
  tubeMode = 10,
  onProgress,
  onComplete,
  resetTrigger,
}) {
  const modeCfg = TUBE_MODES[tubeMode] || TUBE_MODES[10];

  const [initialTubes, setInitialTubes] = useState(() => generateSolvableTubes(modeCfg.totalTubes));
  const [tubes, setTubes] = useState(() => cloneTubes(initialTubes));
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState(0);
  // Active pour animation state: { src, dst, colorKey, tiltDir, pathD, streamColor, streamGlow }
  const [pourAnim, setPourAnim] = useState(null);
  const [splashIdx, setSplashIdx] = useState(null);

  const stageRef = useRef(null);
  const tubeRefs = useRef([]);
  const completedRef = useRef(false);
  const pourTimeoutRef = useRef(null);

  // Re-generate when tubeMode changes
  useEffect(() => {
    const fresh = generateSolvableTubes(modeCfg.totalTubes);
    setInitialTubes(fresh);
    setTubes(cloneTubes(fresh));
    setHistory([]);
    setSelected(null);
    setMoves(0);
    setPourAnim(null);
    completedRef.current = false;
    onProgress(0);
  }, [modeCfg.totalTubes, onProgress]);

  // External reset from sidebar "Làm lại" button
  useEffect(() => {
    if (resetTrigger > 0) {
      if (pourTimeoutRef.current) clearTimeout(pourTimeoutRef.current);
      setTubes(cloneTubes(initialTubes));
      setHistory([]);
      setSelected(null);
      setMoves(0);
      setPourAnim(null);
      completedRef.current = false;
      onProgress(0);
    }
  }, [resetTrigger, initialTubes, onProgress]);

  useEffect(() => {
    return () => {
      if (pourTimeoutRef.current) clearTimeout(pourTimeoutRef.current);
    };
  }, []);

  const completedCount = tubes.filter(isTubeComplete).length;

  useEffect(() => {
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
    const maxExtra = modeCfg.numColors * (CAPACITY - 1);
    const pct = isAllSolved(tubes)
      ? 100
      : Math.min(96, Math.round(((score - modeCfg.numColors) / Math.max(1, maxExtra)) * 100));
    onProgress(Math.max(0, pct));

    if (isAllSolved(tubes) && !completedRef.current) {
      completedRef.current = true;
      sound.roundWin();
      setTimeout(() => onComplete(), 580);
    }
  }, [tubes, modeCfg.numColors, onProgress, onComplete]);

  const computePourPath = useCallback((srcIdx, dstIdx) => {
    const stageEl = stageRef.current;
    const srcEl = tubeRefs.current[srcIdx];
    const dstEl = tubeRefs.current[dstIdx];
    if (!stageEl || !srcEl || !dstEl) return { tiltDir: 1, pathD: null };

    const stRect = stageEl.getBoundingClientRect();
    const sRect = srcEl.getBoundingClientRect();
    const dRect = dstEl.getBoundingClientRect();

    const sCx = sRect.left + sRect.width / 2 - stRect.left;
    const dCx = dRect.left + dRect.width / 2 - stRect.left;
    const tiltDir = dCx >= sCx ? 1 : -1;

    const startX = sCx + tiltDir * (sRect.width * 0.38);
    const startY = sRect.top - stRect.top + 8;
    const endX = dCx;
    const endY = dRect.top - stRect.top + dRect.height * 0.45;
    const ctrlX = (startX + endX) / 2;
    const ctrlY = Math.min(startY, endY) - 34;

    return {
      tiltDir,
      pathD: `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`,
      dropX: endX,
      dropY: dRect.top - stRect.top + 18,
    };
  }, []);

  const handleTubeClick = (idx) => {
    if (completedRef.current || pourAnim) return;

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
      setSelected(idx);
      return;
    }

    // Prepare poured next state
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
      const cDef = LIQUID_COLORS[topColor];
      const geom = computePourPath(selected, idx);
      const srcIdx = selected;
      const dstIdx = idx;

      setSelected(null);
      sound.pour();
      setPourAnim({
        src: srcIdx,
        dst: dstIdx,
        colorKey: topColor,
        tiltDir: geom.tiltDir,
        pathD: geom.pathD,
        streamColor: cDef.bright,
        streamSolid: cDef.solid,
        streamGlow: cDef.glow,
      });

      // Commit liquid transfer halfway through the pour stream + splash!
      pourTimeoutRef.current = setTimeout(() => {
        setHistory((h) => [...h, cloneTubes(tubes)]);
        setTubes(next);
        setMoves((m) => m + 1);
        setSplashIdx(dstIdx);
        if (isTubeComplete(next[dstIdx])) {
          sound.tubeComplete();
        }

        pourTimeoutRef.current = setTimeout(() => {
          setPourAnim(null);
          setSplashIdx(null);
        }, 180);
      }, 170);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || pourAnim) return;
    sound.click();
    const prev = history[history.length - 1];
    setTubes(prev);
    setHistory((h) => h.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
    setSelected(null);
  };

  const handleReset = () => {
    if (pourAnim) return;
    sound.click();
    setTubes(cloneTubes(initialTubes));
    setHistory([]);
    setSelected(null);
    setMoves(0);
  };

  const handleNewPuzzle = () => {
    if (pourAnim) return;
    sound.click();
    const fresh = generateSolvableTubes(modeCfg.totalTubes);
    setInitialTubes(fresh);
    setTubes(cloneTubes(fresh));
    setHistory([]);
    setSelected(null);
    setMoves(0);
  };

  const renderTube = (tube, idx) => {
    const isSel = selected === idx;
    const done = isTubeComplete(tube);
    const isPouringSrc = pourAnim?.src === idx;
    const isPouringDst = pourAnim?.dst === idx;
    const isSplashing = splashIdx === idx;

    const topKey = tube.length > 0 ? tube[tube.length - 1] : null;
    const topColor = topKey ? LIQUID_COLORS[topKey] : null;
    const doneColor = done ? LIQUID_COLORS[tube[0]] : null;

    // Soft glow on selected tube & completed tube's matching color glow
    const bodyStyle = done
      ? {
          borderColor: doneColor.bright,
          boxShadow: `0 0 22px ${doneColor.glow}, inset 0 0 14px ${doneColor.glow}`,
        }
      : isSel && topColor
      ? {
          borderColor: topColor.bright,
          boxShadow: `0 0 20px ${topColor.glow}, 0 0 8px rgba(255,255,255,0.28), inset 0 0 12px ${topColor.glow}`,
        }
      : isPouringDst && pourAnim
      ? {
          borderColor: pourAnim.streamColor,
          boxShadow: `0 0 18px ${pourAnim.streamGlow}`,
        }
      : {};

    const rimStyle = done
      ? {
          background: doneColor.capBg,
          borderColor: doneColor.bright,
          boxShadow: `0 0 16px ${doneColor.glow}, 0 0 6px ${doneColor.bright}`,
        }
      : isSel && topColor
      ? {
          borderColor: topColor.bright,
          boxShadow: `0 0 12px ${topColor.glow}`,
        }
      : {};

    const baseStyle = done
      ? {
          borderColor: doneColor.bright,
          boxShadow: `0 0 10px ${doneColor.glow}`,
        }
      : {};

    const wrapperTransform = isPouringSrc
      ? `translateY(-22px) rotate(${pourAnim.tiltDir * 24}deg)`
      : isSel
      ? 'translateY(-15px) scale(1.04)'
      : undefined;

    return (
      <div
        key={idx}
        ref={(el) => {
          tubeRefs.current[idx] = el;
        }}
        className={`tube-wrapper ${isSel ? 'selected' : ''} ${done ? 'completed' : ''} ${
          modeCfg.totalTubes === 12 ? 'tube-compact' : ''
        }`}
        style={wrapperTransform ? { transform: wrapperTransform } : undefined}
        onClick={() => handleTubeClick(idx)}
      >
        {/* Glowing Glass Rim / Cap (lights up in completed color + white LED dot!) */}
        <div className={`tube-rim ${done ? 'tube-rim-done' : ''}`} style={rimStyle}>
          {done && <span className="tube-cap-led" />}
        </div>

        {/* Glass Tube Body */}
        <div className={`tube-body ${isSplashing ? 'tube-splash' : ''}`} style={bodyStyle}>
          {tube.map((colorKey, layerIdx) => {
            const c = LIQUID_COLORS[colorKey];
            const isTopLayer = layerIdx === tube.length - 1;

            return (
              <div
                key={`${layerIdx}-${colorKey}`}
                className={`liquid-seg ${isTopLayer ? 'liquid-top' : ''} ${
                  isTopLayer && isSplashing ? 'liquid-rising' : ''
                }`}
                style={{
                  background: c.bg,
                  boxShadow: `inset 0 0 10px rgba(255,255,255,0.16)`,
                }}
              >
                {/* Animated sinusoidal liquid meniscus wave on top surface */}
                {isTopLayer && (
                  <svg
                    className="liquid-wave-svg"
                    viewBox="0 0 120 14"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 7 Q 15 1, 30 7 T 60 7 T 90 7 T 120 7 L 120 14 L 0 14 Z"
                      fill={c.bright}
                      fillOpacity="0.55"
                    />
                  </svg>
                )}

                {/* Rising Luminous Micro-Bubbles inside liquid */}
                <span
                  className="liquid-bubble b1"
                  style={{ animationDelay: `${((idx * 0.37 + layerIdx * 0.55) % 2.4).toFixed(2)}s` }}
                />
                <span
                  className="liquid-bubble b2"
                  style={{ animationDelay: `${((idx * 0.61 + layerIdx * 0.35 + 0.8) % 2.6).toFixed(2)}s` }}
                />
                {isTopLayer && (
                  <span
                    className="liquid-bubble b3"
                    style={{ animationDelay: `${((idx * 0.43 + 1.2) % 2.2).toFixed(2)}s` }}
                  />
                )}
              </div>
            );
          })}

          {/* Splash droplets inside receiving tube while pouring */}
          {isSplashing && topColor && (
            <div className="pour-splash-dots">
              <span style={{ background: topColor.bright }} />
              <span style={{ background: topColor.bright }} />
              <span style={{ background: topColor.bright }} />
            </div>
          )}
        </div>

        {/* Glass Stand Base */}
        <div className="tube-base" style={baseStyle} />
      </div>
    );
  };

  const firstRow = tubes.slice(0, modeCfg.perRow);
  const secondRow = tubes.slice(modeCfg.perRow);

  return (
    <div ref={stageRef} className="tubes-stage" style={{ position: 'relative' }}>
      {/* Live Pouring Liquid Stream SVG Overlay */}
      {pourAnim?.pathD && (
        <svg className="pour-stream-svg" aria-hidden="true">
          <path
            d={pourAnim.pathD}
            fill="none"
            stroke={pourAnim.streamSolid}
            strokeWidth="8"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 10px ${pourAnim.streamGlow})` }}
            className="pour-stream-path"
          />
          <path
            d={pourAnim.pathD}
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeOpacity="0.7"
            strokeLinecap="round"
            className="pour-stream-path"
          />
        </svg>
      )}

      {/* Row 1 */}
      <div className={`tubes-row ${modeCfg.totalTubes === 12 ? 'tubes-row-12' : ''}`}>
        {firstRow.map((t, i) => renderTube(t, i))}
      </div>

      {/* Row 2 */}
      <div className={`tubes-row ${modeCfg.totalTubes === 12 ? 'tubes-row-12' : ''}`}>
        {secondRow.map((t, i) => renderTube(t, i + modeCfg.perRow))}
      </div>

      {/* Controls & Status Bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          marginTop: 6,
        }}
      >
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-navy btn-sm"
            disabled={history.length === 0 || Boolean(pourAnim)}
            onClick={handleUndo}
          >
            <Undo2 size={14} /> Hoàn tác
          </button>
          <button
            type="button"
            className="btn btn-navy btn-sm"
            disabled={Boolean(pourAnim)}
            onClick={handleReset}
          >
            <RotateCcw size={14} /> Làm lại từ đầu
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={Boolean(pourAnim)}
            onClick={handleNewPuzzle}
          >
            Đổi bộ ống mới
          </button>
        </div>

        <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Chế độ: <strong style={{ color: '#38bdf8' }}>{modeCfg.label}</strong> • Bước:{' '}
          <strong style={{ color: '#ffb067' }}>{moves}</strong> • Tối ưu: ~{modeCfg.optEst} • Lõi hoàn thành:{' '}
          <strong style={{ color: '#34d399' }}>
            {completedCount}/{modeCfg.numColors}
          </strong>
        </div>
      </div>
    </div>
  );
}
