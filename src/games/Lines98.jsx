import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { sound } from '../utils/sound';

const SIZE = 9;
const MIN_LINE = 5;

const BALL_PALETTE = [
  { id: 0, name: 'Xanh dương', bg: 'radial-gradient(circle at 32% 28%, #93c5fd, #2563eb 58%, #1e3a8a)', glow: 'rgba(59,130,246,0.65)', mark: '◇' },
  { id: 1, name: 'Lục bảo', bg: 'radial-gradient(circle at 32% 28%, #86efac, #16a34a 58%, #14532d)', glow: 'rgba(34,197,94,0.65)', mark: '△' },
  { id: 2, name: 'Tím neon', bg: 'radial-gradient(circle at 32% 28%, #e9d5ff, #9333ea 58%, #581c87)', glow: 'rgba(168,85,247,0.65)', mark: '○' },
  { id: 3, name: 'Đỏ ruby', bg: 'radial-gradient(circle at 32% 28%, #fca5a5, #dc2626 58%, #7f1d1d)', glow: 'rgba(239,68,68,0.65)', mark: '□' },
  { id: 4, name: 'Vàng gold', bg: 'radial-gradient(circle at 32% 28%, #fef08a, #eab308 58%, #854d0e)', glow: 'rgba(250,204,21,0.65)', mark: '+' },
  { id: 5, name: 'Trắng bạc', bg: 'radial-gradient(circle at 32% 28%, #ffffff, #cbd5e1 62%, #64748b)', glow: 'rgba(226,232,240,0.65)', mark: '○' },
  { id: 6, name: 'Cam Happy Vivu', bg: 'radial-gradient(circle at 32% 28%, #fdba74, #ff6b1a 58%, #9a3412)', glow: 'rgba(255,107,26,0.72)', mark: '★' },
];

function createEmptyGrid() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
}

function cloneGrid(g) {
  return g.map((row) => [...row]);
}

function getEmptyCells(grid) {
  const res = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] === null) res.push([r, c]);
    }
  }
  return res;
}

function pickRandomColors(count, numColors) {
  return Array.from({ length: count }, () => Math.floor(Math.random() * numColors));
}

function pickNextPreviews(grid, colors) {
  const empties = getEmptyCells(grid);
  for (let i = empties.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [empties[i], empties[j]] = [empties[j], empties[i]];
  }
  return empties.slice(0, colors.length).map(([r, c], idx) => ({ r, c, color: colors[idx] }));
}

function findPath(grid, start, end) {
  if (start.r === end.r && start.c === end.c) return null;
  if (grid[end.r][end.c] !== null) return null;

  const visited = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
  const parent = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const queue = [{ r: start.r, c: start.c }];
  visited[start.r][start.c] = true;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.r === end.r && cur.c === end.c) {
      const path = [];
      let p = cur;
      while (p) {
        path.push(p);
        p = parent[p.r][p.c];
      }
      return path.reverse();
    }
    for (const [dr, dc] of dirs) {
      const nr = cur.r + dr;
      const nc = cur.c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !visited[nr][nc] && grid[nr][nc] === null) {
        visited[nr][nc] = true;
        parent[nr][nc] = cur;
        queue.push({ r: nr, c: nc });
      }
    }
  }
  return null;
}

function findLinesToClear(grid) {
  const toClear = new Set();
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const color = grid[r][c];
      if (color === null) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && grid[nr][nc] === color) {
          line.push([nr, nc]);
          nr += dr;
          nc += dc;
        }
        if (line.length >= MIN_LINE) {
          line.forEach(([lr, lc]) => toClear.add(`${lr},${lc}`));
        }
      }
    }
  }

  return Array.from(toClear).map((s) => s.split(',').map(Number));
}

function buildInitialBoard(numColors) {
  const g = createEmptyGrid();
  const empties = getEmptyCells(g);
  for (let i = empties.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [empties[i], empties[j]] = [empties[j], empties[i]];
  }
  for (let i = 0; i < 6; i++) {
    const [r, c] = empties[i];
    g[r][c] = Math.floor(Math.random() * numColors);
  }
  const previews = pickNextPreviews(g, pickRandomColors(3, numColors));
  return { grid: g, previews };
}

export default function Lines98({
  targetScore = 250,
  numColors = 7,
  onProgress,
  onComplete,
}) {
  const safeColors = Math.max(5, Math.min(7, numColors));
  const [{ grid: initG, previews: initP }] = useState(() => buildInitialBoard(safeColors));

  const [grid, setGrid] = useState(initG);
  const [previews, setPreviews] = useState(initP);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [turns, setTurns] = useState(0);
  const [animPath, setAnimPath] = useState(null); // { color, stepIdx, path }
  const [poppingCells, setPoppingCells] = useState(new Set());
  const [boardResetNotice, setBoardResetNotice] = useState(false);

  const completedRef = useRef(false);
  const busyRef = useRef(false);

  const reportScore = useCallback(
    (nextScore) => {
      const pct = Math.min(100, Math.round((nextScore / Math.max(1, targetScore)) * 100));
      onProgress(pct);
      if (nextScore >= targetScore && !completedRef.current) {
        completedRef.current = true;
        sound.roundWin();
        setTimeout(() => onComplete(), 480);
      }
    },
    [targetScore, onProgress, onComplete]
  );

  const handleReset = useCallback(() => {
    sound.click();
    const fresh = buildInitialBoard(safeColors);
    setGrid(fresh.grid);
    setPreviews(fresh.previews);
    setSelected(null);
    setScore(0);
    setTurns(0);
    setAnimPath(null);
    setPoppingCells(new Set());
    busyRef.current = false;
    completedRef.current = false;
    onProgress(0);
  }, [safeColors, onProgress]);

  // Reset if settings change
  useEffect(() => {
    const fresh = buildInitialBoard(safeColors);
    setGrid(fresh.grid);
    setPreviews(fresh.previews);
    setSelected(null);
    setScore(0);
    setTurns(0);
    setAnimPath(null);
    busyRef.current = false;
    completedRef.current = false;
  }, [safeColors, targetScore]);

  const finishMove = useCallback(
    (nextGrid, movedTo, currentScore) => {
      const cleared = findLinesToClear(nextGrid);
      if (cleared.length > 0) {
        sound.lineClear(Math.min(4, Math.ceil(cleared.length / 2)));
        const pts = 10 + (cleared.length - MIN_LINE) * 5 + (cleared.length >= 6 ? 10 : 0);
        const popSet = new Set(cleared.map(([r, c]) => `${r},${c}`));
        setPoppingCells(popSet);

        setTimeout(() => {
          const afterClear = cloneGrid(nextGrid);
          cleared.forEach(([r, c]) => {
            afterClear[r][c] = null;
          });
          setGrid(afterClear);
          setPoppingCells(new Set());
          const updatedScore = currentScore + pts;
          setScore(updatedScore);
          reportScore(updatedScore);
          busyRef.current = false;
        }, 220);
        return;
      }

      // No line formed -> spawn the 3 previewed balls
      const grown = cloneGrid(nextGrid);
      const remainingEmpties = () => getEmptyCells(grown);

      for (const pv of previews) {
        if (grown[pv.r][pv.c] === null) {
          grown[pv.r][pv.c] = pv.color;
        } else {
          const emps = remainingEmpties();
          if (emps.length > 0) {
            const [er, ec] = emps[Math.floor(Math.random() * emps.length)];
            grown[er][ec] = pv.color;
          }
        }
      }

      // Check if newly spawned balls accidentally formed a line
      const bonusCleared = findLinesToClear(grown);
      if (bonusCleared.length > 0) {
        sound.lineClear(2);
        const pts = 10 + (bonusCleared.length - MIN_LINE) * 5;
        bonusCleared.forEach(([r, c]) => {
          grown[r][c] = null;
        });
        const updatedScore = currentScore + pts;
        setScore(updatedScore);
        reportScore(updatedScore);
      }

      // Check board full -> clear 40% random balls gently so player keeps racing
      const emptiesAfter = getEmptyCells(grown);
      if (emptiesAfter.length <= 2) {
        sound.error();
        setBoardResetNotice(true);
        setTimeout(() => setBoardResetNotice(false), 1600);
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            if (grown[r][c] !== null && Math.random() < 0.45) {
              grown[r][c] = null;
            }
          }
        }
      }

      setGrid(grown);
      setPreviews(pickNextPreviews(grown, pickRandomColors(3, safeColors)));
      busyRef.current = false;
    },
    [previews, safeColors, reportScore]
  );

  const handleCellClick = (r, c) => {
    if (busyRef.current || completedRef.current) return;

    const val = grid[r][c];
    if (val !== null) {
      sound.click();
      setSelected((cur) => (cur && cur.r === r && cur.c === c ? null : { r, c }));
      return;
    }

    if (!selected) return;

    const path = findPath(grid, selected, { r, c });
    if (!path) {
      sound.error();
      return;
    }

    busyRef.current = true;
    const movingColor = grid[selected.r][selected.c];
    const startGrid = cloneGrid(grid);
    startGrid[selected.r][selected.c] = null;
    setGrid(startGrid);
    setSelected(null);
    setTurns((t) => t + 1);
    sound.click();

    // Fast smooth step animation along BFS path
    const stepMs = Math.max(18, Math.min(34, Math.floor(170 / Math.max(1, path.length))));
    let idx = 0;
    const interval = setInterval(() => {
      idx++;
      if (idx >= path.length) {
        clearInterval(interval);
        setAnimPath(null);
        const landed = cloneGrid(startGrid);
        landed[r][c] = movingColor;
        setGrid(landed);
        finishMove(landed, { r, c }, score);
      } else {
        setAnimPath({ color: movingColor, r: path[idx].r, c: path[idx].c });
      }
    }, stepMs);
  };

  const previewMap = {};
  previews.forEach((pv) => {
    previewMap[`${pv.r},${pv.c}`] = pv.color;
  });

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      {/* Top Board HUD Strip (exact match to screenshot) */}
      <div
        style={{
          width: '100%',
          maxWidth: 472,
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
          Điểm: <strong style={{ color: '#fff' }}>{score}</strong> / {targetScore}
        </span>
        <span className="mono" style={{ color: 'var(--text-secondary)' }}>
          Lượt: {turns}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Tới:</span>
          {previews.map((pv, i) => (
            <span
              key={i}
              style={{
                width: 13,
                height: 13,
                borderRadius: '50%',
                background: BALL_PALETTE[pv.color].bg,
                boxShadow: `0 0 8px ${BALL_PALETTE[pv.color].glow}`,
                display: 'inline-block',
              }}
            />
          ))}
        </div>
      </div>

      {/* 9x9 Neon Grid Board */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 472,
          aspectRatio: '1 / 1',
          padding: 8,
          borderRadius: 16,
          background: 'rgba(7, 17, 38, 0.96)',
          border: '2px solid rgba(255, 138, 61, 0.55)',
          boxShadow: '0 0 32px rgba(255, 107, 26, 0.18), inset 0 0 28px rgba(0,0,0,0.6)',
          display: 'grid',
          gridTemplateColumns: `repeat(${SIZE}, 1fr)`,
          gridTemplateRows: `repeat(${SIZE}, 1fr)`,
          gap: 3,
        }}
      >
        {grid.map((row, r) =>
          row.map((cellColor, c) => {
            const isSel = selected && selected.r === r && selected.c === c;
            const isAnimHere = animPath && animPath.r === r && animPath.c === c;
            const displayColor = isAnimHere ? animPath.color : cellColor;
            const isPop = poppingCells.has(`${r},${c}`);
            const previewColor = displayColor === null ? previewMap[`${r},${c}`] : undefined;
            const checkerDark = (r + c) % 2 === 0;

            return (
              <div
                key={`${r}-${c}`}
                onClick={() => handleCellClick(r, c)}
                style={{
                  position: 'relative',
                  borderRadius: 7,
                  background: checkerDark ? 'rgba(18, 35, 68, 0.85)' : 'rgba(13, 26, 52, 0.85)',
                  border: isSel
                    ? '2px solid #ff8a3d'
                    : '1px solid rgba(110, 155, 225, 0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: isSel ? '0 0 14px rgba(255, 107, 26, 0.65)' : 'none',
                  transition: 'border-color 0.14s ease',
                }}
              >
                {displayColor !== null ? (
                  <div
                    className={`lines98-ball ${isSel ? 'selected' : ''} ${isPop ? 'popping' : ''}`}
                    style={{
                      background: BALL_PALETTE[displayColor].bg,
                      boxShadow: `0 4px 12px rgba(0,0,0,0.45), 0 0 12px ${BALL_PALETTE[displayColor].glow}`,
                    }}
                  >
                    <span className="lines98-mark">{BALL_PALETTE[displayColor].mark}</span>
                  </div>
                ) : previewColor !== undefined ? (
                  <div
                    style={{
                      width: '32%',
                      height: '32%',
                      borderRadius: '50%',
                      background: BALL_PALETTE[previewColor].bg,
                      boxShadow: `0 0 8px ${BALL_PALETTE[previewColor].glow}`,
                      opacity: 0.85,
                    }}
                  />
                ) : null}
              </div>
            );
          })
        )}

        {boardResetNotice && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'rgba(255, 107, 26, 0.95)',
              color: '#fff',
              padding: '10px 18px',
              borderRadius: 12,
              fontWeight: 900,
              fontSize: '0.86rem',
              boxShadow: '0 8px 28px rgba(0,0,0,0.6)',
              pointerEvents: 'none',
            }}
          >
            Đầy bàn — Giải phóng bớt bi để tiếp tục!
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button type="button" className="btn btn-navy btn-sm" onClick={handleReset}>
          <RotateCcw size={14} /> Chơi lại bàn mới
        </button>
        <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {safeColors} màu bi • Xếp ≥ 5 bi thẳng hàng
        </span>
      </div>
    </div>
  );
}
