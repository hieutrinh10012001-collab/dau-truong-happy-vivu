import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, RotateCcw, Undo2, Lightbulb } from 'lucide-react';
import { sound } from '../utils/sound';

const GRID = 6;
const CELL = 58;
const GAP = 5;

const BLOCK_STYLES = {
  target: {
    bg: 'linear-gradient(135deg, #ff2e55 0%, #ff7b1a 100%)',
    border: '#ffb067',
    shadow: '0 0 24px rgba(255, 78, 42, 0.65)',
  },
  cyan: {
    bg: 'linear-gradient(180deg, rgba(16, 42, 76, 0.94), rgba(9, 25, 49, 0.96))',
    border: '#38bdf8',
    shadow: '0 0 14px rgba(56, 189, 248, 0.35)',
  },
  amber: {
    bg: 'linear-gradient(180deg, rgba(46, 36, 16, 0.92), rgba(24, 20, 14, 0.96))',
    border: '#fbbf24',
    shadow: '0 0 14px rgba(251, 191, 36, 0.35)',
  },
  indigo: {
    bg: 'linear-gradient(180deg, rgba(24, 34, 78, 0.94), rgba(14, 21, 52, 0.96))',
    border: '#818cf8',
    shadow: '0 0 14px rgba(129, 140, 248, 0.35)',
  },
  emerald: {
    bg: 'linear-gradient(180deg, rgba(12, 46, 48, 0.94), rgba(8, 28, 34, 0.96))',
    border: '#34d399',
    shadow: '0 0 14px rgba(52, 211, 153, 0.35)',
  },
};

// Verified, 100% BFS-solvable 6x6 Rush Hour boards (optimal: 8, 6, 16 moves)
const PUZZLES = [
  [
    { id: 'T', x: 1, y: 2, len: 2, dir: 'h', theme: 'target', isTarget: true },
    { id: 'A', x: 0, y: 0, len: 2, dir: 'h', theme: 'amber' },
    { id: 'B', x: 0, y: 1, len: 3, dir: 'v', theme: 'cyan' },
    { id: 'C', x: 3, y: 1, len: 3, dir: 'v', theme: 'emerald' },
    { id: 'D', x: 5, y: 0, len: 3, dir: 'v', theme: 'cyan' },
    { id: 'E', x: 0, y: 4, len: 2, dir: 'v', theme: 'indigo' },
    { id: 'F', x: 4, y: 4, len: 2, dir: 'h', theme: 'amber' },
    { id: 'G', x: 2, y: 5, len: 3, dir: 'h', theme: 'indigo' },
  ],
  [
    { id: 'T', x: 0, y: 2, len: 2, dir: 'h', theme: 'target', isTarget: true },
    { id: 'A', x: 0, y: 0, len: 2, dir: 'v', theme: 'cyan' },
    { id: 'B', x: 3, y: 0, len: 3, dir: 'h', theme: 'amber' },
    { id: 'C', x: 2, y: 1, len: 2, dir: 'v', theme: 'emerald' },
    { id: 'D', x: 5, y: 1, len: 3, dir: 'v', theme: 'cyan' },
    { id: 'E', x: 0, y: 3, len: 3, dir: 'h', theme: 'indigo' },
    { id: 'F', x: 3, y: 3, len: 2, dir: 'v', theme: 'amber' },
    { id: 'G', x: 4, y: 4, len: 2, dir: 'h', theme: 'cyan' },
    { id: 'H', x: 0, y: 5, len: 3, dir: 'h', theme: 'indigo' },
  ],
  [
    { id: 'T', x: 1, y: 2, len: 2, dir: 'h', theme: 'target', isTarget: true },
    { id: 'A', x: 0, y: 0, len: 3, dir: 'v', theme: 'cyan' },
    { id: 'B', x: 1, y: 0, len: 2, dir: 'h', theme: 'amber' },
    { id: 'C', x: 3, y: 0, len: 3, dir: 'v', theme: 'cyan' },
    { id: 'D', x: 4, y: 1, len: 2, dir: 'v', theme: 'emerald' },
    { id: 'E', x: 5, y: 0, len: 3, dir: 'v', theme: 'amber' },
    { id: 'F', x: 0, y: 3, len: 2, dir: 'h', theme: 'indigo' },
    { id: 'G', x: 2, y: 3, len: 2, dir: 'v', theme: 'cyan' },
    { id: 'H', x: 3, y: 4, len: 3, dir: 'h', theme: 'indigo' },
    { id: 'I', x: 0, y: 5, len: 3, dir: 'h', theme: 'amber' },
  ],
];

function cloneBlocks(blocks) {
  return blocks.map((b) => ({ ...b }));
}

function buildOccupancy(blocks, excludeId = null) {
  const grid = Array.from({ length: GRID }, () => Array(GRID).fill(null));
  for (const b of blocks) {
    if (b.id === excludeId) continue;
    for (let i = 0; i < b.len; i++) {
      const gx = b.dir === 'h' ? b.x + i : b.x;
      const gy = b.dir === 'v' ? b.y + i : b.y;
      if (gx >= 0 && gx < GRID && gy >= 0 && gy < GRID) {
        grid[gy][gx] = b.id;
      }
    }
  }
  return grid;
}

function getBounds(blocks, block) {
  const occ = buildOccupancy(blocks, block.id);
  if (block.dir === 'h') {
    let minX = block.x;
    while (minX > 0 && !occ[block.y][minX - 1]) minX--;
    let maxX = block.x;
    while (maxX + block.len < GRID && !occ[block.y][maxX + block.len]) maxX++;
    return { min: minX, max: maxX };
  } else {
    let minY = block.y;
    while (minY > 0 && !occ[minY - 1][block.x]) minY--;
    let maxY = block.y;
    while (maxY + block.len < GRID && !occ[maxY + block.len][block.x]) maxY++;
    return { min: minY, max: maxY };
  }
}

// Fast BFS solver to compute exact optimal moves & next hint step
function solveUnblock(startBlocks) {
  const encode = (bs) => bs.map((b) => (b.dir === 'h' ? b.x : b.y)).join(',');
  const visited = new Set([encode(startBlocks)]);
  const queue = [{ blocks: startBlocks, firstMove: null, depth: 0 }];
  let head = 0;

  while (head < queue.length && head < 35000) {
    const { blocks, firstMove, depth } = queue[head++];
    const target = blocks[0];
    if (target.x + target.len === GRID) {
      return { solvable: true, optimal: depth, nextMove: firstMove };
    }
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const { min, max } = getBounds(blocks, b);
      const cur = b.dir === 'h' ? b.x : b.y;
      for (let pos = min; pos <= max; pos++) {
        if (pos === cur) continue;
        const next = blocks.map((item, idx) =>
          idx === i ? { ...item, x: b.dir === 'h' ? pos : item.x, y: b.dir === 'v' ? pos : item.y } : item
        );
        const key = encode(next);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            blocks: next,
            firstMove: firstMove || { id: b.id, pos },
            depth: depth + 1,
          });
        }
      }
    }
  }
  return { solvable: false, optimal: 12, nextMove: null };
}

export default function UnblockMatrix({ onProgress, onComplete, resetTrigger }) {
  const [puzzleIdx, setPuzzleIdx] = useState(() => Math.floor(Math.random() * PUZZLES.length));
  const [blocks, setBlocks] = useState(() => cloneBlocks(PUZZLES[puzzleIdx]));
  const [history, setHistory] = useState([]);
  const [moves, setMoves] = useState(0);
  const [dragState, setDragState] = useState(null);
  const [hintId, setHintId] = useState(null);
  const [escaped, setEscaped] = useState(false);
  const completedRef = useRef(false);

  const initialOptimal = useMemo(() => solveUnblock(PUZZLES[puzzleIdx]).optimal, [puzzleIdx]);

  useEffect(() => {
    if (resetTrigger > 0) {
      setBlocks(cloneBlocks(PUZZLES[puzzleIdx]));
      setHistory([]);
      setMoves(0);
      setEscaped(false);
      completedRef.current = false;
      onProgress(0);
    }
  }, [resetTrigger, puzzleIdx, onProgress]);

  useEffect(() => {
    const target = blocks[0];
    if (!target) return;
    const reached = target.x + target.len >= GRID;
    const pct = reached ? 100 : Math.min(92, Math.round((target.x / (GRID - target.len)) * 75 + Math.min(20, moves * 2)));
    onProgress(pct);

    if (reached && !completedRef.current) {
      completedRef.current = true;
      setEscaped(true);
      sound.roundWin();
      setTimeout(() => onComplete(), 650);
    }
  }, [blocks, moves, onProgress, onComplete]);

  // Pointer drag for smooth sliding
  useEffect(() => {
    if (!dragState) return;
    const stepPx = CELL + GAP;

    const onMove = (e) => {
      const deltaPx =
        dragState.dir === 'h'
          ? e.clientX - dragState.startClientX
          : e.clientY - dragState.startClientY;
      const rawOffset = Math.round(deltaPx / stepPx);
      const desired = Math.max(dragState.min, Math.min(dragState.max, dragState.origPos + rawOffset));

      setDragState((d) => (d ? { ...d, currentPos: desired } : null));
    };

    const onUp = () => {
      setDragState((d) => {
        if (!d) return null;
        if (d.currentPos !== d.origPos) {
          sound.slide();
          setHistory((h) => [...h, cloneBlocks(blocks)]);
          setBlocks((prev) =>
            prev.map((b) =>
              b.id === d.id
                ? { ...b, x: b.dir === 'h' ? d.currentPos : b.x, y: b.dir === 'v' ? d.currentPos : b.y }
                : b
            )
          );
          setMoves((m) => m + 1);
          setHintId(null);
        }
        return null;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragState, blocks]);

  const startDrag = (e, block) => {
    if (completedRef.current) return;
    e.preventDefault();
    const { min, max } = getBounds(blocks, block);
    const origPos = block.dir === 'h' ? block.x : block.y;
    setDragState({
      id: block.id,
      dir: block.dir,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPos,
      currentPos: origPos,
      min,
      max,
    });
  };

  const handleHint = () => {
    const sol = solveUnblock(blocks);
    if (!sol.nextMove) return;
    sound.click();
    const { id, pos } = sol.nextMove;
    setHintId(id);
    setHistory((h) => [...h, cloneBlocks(blocks)]);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, x: b.dir === 'h' ? pos : b.x, y: b.dir === 'v' ? pos : b.y } : b
      )
    );
    setMoves((m) => m + 1);
    setTimeout(() => setHintId(null), 650);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    sound.click();
    setBlocks(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
  };

  const handleReset = () => {
    sound.click();
    setBlocks(cloneBlocks(PUZZLES[puzzleIdx]));
    setHistory([]);
    setMoves(0);
    setEscaped(false);
    completedRef.current = false;
  };

  const handleSwitchBoard = () => {
    sound.click();
    const nextIdx = (puzzleIdx + 1) % PUZZLES.length;
    setPuzzleIdx(nextIdx);
    setBlocks(cloneBlocks(PUZZLES[nextIdx]));
    setHistory([]);
    setMoves(0);
    setEscaped(false);
    completedRef.current = false;
  };

  const boardDim = GRID * CELL + (GRID + 1) * GAP;
  const exitTop = GAP + 2 * (CELL + GAP);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
        {/* 6x6 Matrix Frame */}
        <div
          style={{
            width: boardDim,
            height: boardDim,
            position: 'relative',
            borderRadius: 16,
            background: 'rgba(6, 15, 34, 0.94)',
            border: '2px solid rgba(56, 189, 248, 0.65)',
            boxShadow: '0 0 34px rgba(56, 189, 248, 0.18), 0 0 50px rgba(255, 107, 26, 0.1)',
            touchAction: 'none',
          }}
        >
          {/* Background 6x6 cells */}
          {Array.from({ length: GRID * GRID }).map((_, idx) => {
            const r = Math.floor(idx / GRID);
            const c = idx % GRID;
            const isExitLane = r === 2 && c === 5;
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: GAP + c * (CELL + GAP),
                  top: GAP + r * (CELL + GAP),
                  width: CELL,
                  height: CELL,
                  borderRadius: 8,
                  background: isExitLane ? 'rgba(244, 63, 94, 0.15)' : 'rgba(13, 29, 60, 0.55)',
                  border: isExitLane
                    ? '1px dashed rgba(255, 107, 26, 0.55)'
                    : '1px solid rgba(110, 155, 225, 0.12)',
                }}
              />
            );
          })}

          {/* Open Gate Gap on Right Wall Row 3 */}
          <div
            style={{
              position: 'absolute',
              right: -4,
              top: exitTop - 2,
              width: 8,
              height: CELL + 4,
              background: '#08152f',
              zIndex: 2,
            }}
          />

          {/* Sliding Neon Blocks */}
          {blocks.map((b) => {
            const isDragging = dragState?.id === b.id;
            const drawX = isDragging && b.dir === 'h' ? dragState.currentPos : b.x;
            const drawY = isDragging && b.dir === 'v' ? dragState.currentPos : b.y;
            const styleDef = BLOCK_STYLES[b.theme] || BLOCK_STYLES.cyan;

            const leftPx = GAP + drawX * (CELL + GAP) + (b.isTarget && escaped ? 82 : 0);
            const topPx = GAP + drawY * (CELL + GAP);
            const widthPx = b.dir === 'h' ? b.len * CELL + (b.len - 1) * GAP : CELL;
            const heightPx = b.dir === 'v' ? b.len * CELL + (b.len - 1) * GAP : CELL;

            return (
              <div
                key={b.id}
                onPointerDown={(e) => startDrag(e, b)}
                style={{
                  position: 'absolute',
                  left: leftPx,
                  top: topPx,
                  width: widthPx,
                  height: heightPx,
                  borderRadius: 11,
                  background: styleDef.bg,
                  border: `2px solid ${hintId === b.id ? '#ffffff' : styleDef.border}`,
                  boxShadow: isDragging
                    ? `0 0 26px ${styleDef.border}`
                    : styleDef.shadow,
                  cursor: b.dir === 'h' ? 'ew-resize' : 'ns-resize',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: isDragging ? 'none' : 'left 0.18s ease, top 0.18s ease',
                  zIndex: b.isTarget ? 10 : isDragging ? 9 : 4,
                  userSelect: 'none',
                }}
              >
                {b.isTarget ? (
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: 'rgba(255, 255, 255, 0.24)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Play size={18} fill="#fff" color="#fff" style={{ marginLeft: 2 }} />
                  </div>
                ) : (
                  <div
                    style={{
                      width: b.dir === 'h' ? '64%' : 4,
                      height: b.dir === 'v' ? '64%' : 4,
                      borderRadius: 999,
                      background: 'rgba(255, 255, 255, 0.16)',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* EXIT >>> Marker */}
        <div
          style={{
            position: 'absolute',
            left: boardDim + 10,
            top: exitTop,
            height: CELL,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ff8a3d',
            fontWeight: 900,
            fontSize: '0.8rem',
            letterSpacing: '0.08em',
            textShadow: '0 0 12px rgba(255, 107, 26, 0.7)',
          }}
        >
          <span>EXIT</span>
          <span className="mono" style={{ color: '#fb7185', fontSize: '0.88rem' }}>
            &gt;&gt;&gt;
          </span>
        </div>
      </div>

      {/* Controls & Optimal Moves */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn btn-navy btn-sm"
            disabled={history.length === 0}
            onClick={handleUndo}
          >
            <Undo2 size={14} /> Hoàn tác
          </button>
          <button type="button" className="btn btn-navy btn-sm" onClick={handleReset}>
            <RotateCcw size={14} /> Làm lại
          </button>
          <button type="button" className="btn btn-orange btn-sm" onClick={handleHint}>
            <Lightbulb size={14} /> Gợi ý 1 bước
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleSwitchBoard}>
            Đổi màn ({puzzleIdx + 1}/{PUZZLES.length})
          </button>
        </div>

        <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Bước: <strong style={{ color: '#ffb067' }}>{moves}</strong> • Tối ưu:{' '}
          <strong style={{ color: '#38bdf8' }}>{initialOptimal}</strong>
        </div>
      </div>
    </div>
  );
}
