import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Eye, EyeOff, Shuffle, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

// Draw a classic interlocking jigsaw piece path on a 2D canvas context
function traceJigsawPath(ctx, ox, oy, cell, edges) {
  const { top, right, bottom, left } = edges;
  const tab = cell * 0.22;

  ctx.beginPath();
  ctx.moveTo(ox, oy);

  // Top edge (left -> right)
  if (top === 0) {
    ctx.lineTo(ox + cell, oy);
  } else {
    const dir = -top; // +1 tab protrudes outward (up = -y)
    ctx.lineTo(ox + cell * 0.35, oy);
    ctx.bezierCurveTo(
      ox + cell * 0.32, oy + dir * tab * 0.9,
      ox + cell * 0.25, oy + dir * tab * 1.15,
      ox + cell * 0.5, oy + dir * tab * 1.15
    );
    ctx.bezierCurveTo(
      ox + cell * 0.75, oy + dir * tab * 1.15,
      ox + cell * 0.68, oy + dir * tab * 0.9,
      ox + cell * 0.65, oy
    );
    ctx.lineTo(ox + cell, oy);
  }

  // Right edge (top -> bottom)
  if (right === 0) {
    ctx.lineTo(ox + cell, oy + cell);
  } else {
    const dir = right; // +1 protrudes right (+x)
    ctx.lineTo(ox + cell, oy + cell * 0.35);
    ctx.bezierCurveTo(
      ox + cell + dir * tab * 0.9, oy + cell * 0.32,
      ox + cell + dir * tab * 1.15, oy + cell * 0.25,
      ox + cell + dir * tab * 1.15, oy + cell * 0.5
    );
    ctx.bezierCurveTo(
      ox + cell + dir * tab * 1.15, oy + cell * 0.75,
      ox + cell + dir * tab * 0.9, oy + cell * 0.68,
      ox + cell, oy + cell * 0.65
    );
    ctx.lineTo(ox + cell, oy + cell);
  }

  // Bottom edge (right -> left)
  if (bottom === 0) {
    ctx.lineTo(ox, oy + cell);
  } else {
    const dir = bottom; // +1 protrudes down (+y)
    ctx.lineTo(ox + cell * 0.65, oy + cell);
    ctx.bezierCurveTo(
      ox + cell * 0.68, oy + cell + dir * tab * 0.9,
      ox + cell * 0.75, oy + cell + dir * tab * 1.15,
      ox + cell * 0.5, oy + cell + dir * tab * 1.15
    );
    ctx.bezierCurveTo(
      ox + cell * 0.25, oy + cell + dir * tab * 1.15,
      ox + cell * 0.32, oy + cell + dir * tab * 0.9,
      ox + cell * 0.35, oy + cell
    );
    ctx.lineTo(ox, oy + cell);
  }

  // Left edge (bottom -> top)
  if (left === 0) {
    ctx.lineTo(ox, oy);
  } else {
    const dir = -left; // +1 protrudes left (-x)
    ctx.lineTo(ox, oy + cell * 0.65);
    ctx.bezierCurveTo(
      ox + dir * tab * 0.9, oy + cell * 0.68,
      ox + dir * tab * 1.15, oy + cell * 0.75,
      ox + dir * tab * 1.15, oy + cell * 0.5
    );
    ctx.bezierCurveTo(
      ox + dir * tab * 1.15, oy + cell * 0.25,
      ox + dir * tab * 0.9, oy + cell * 0.32,
      ox, oy + cell * 0.35
    );
    ctx.lineTo(ox, oy);
  }

  ctx.closePath();
}

function buildEdgeMap(grid) {
  // hEdges[r][c] is edge between (r-1,c) and (r,c)
  // vEdges[r][c] is edge between (r,c-1) and (r,c)
  const hEdges = Array.from({ length: grid + 1 }, (_, r) =>
    Array.from({ length: grid }, () => (r === 0 || r === grid ? 0 : Math.random() < 0.5 ? 1 : -1))
  );
  const vEdges = Array.from({ length: grid }, () =>
    Array.from({ length: grid + 1 }, (_, c) => (c === 0 || c === grid ? 0 : Math.random() < 0.5 ? 1 : -1))
  );

  const pieces = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      pieces.push({
        id: r * grid + c,
        row: r,
        col: c,
        edges: {
          top: -hEdges[r][c],
          bottom: hEdges[r + 1][c],
          left: -vEdges[r][c],
          right: vEdges[r][c + 1],
        },
      });
    }
  }
  return pieces;
}

export default function JigsawShift({ gridSize = 4, onProgress, onComplete }) {
  const [pieces, setPieces] = useState([]);
  const [trayOrder, setTrayOrder] = useState([]);
  const [placedIds, setPlacedIds] = useState(new Set());
  const [selectedId, setSelectedId] = useState(null);
  const [wrongSlot, setWrongSlot] = useState(null);
  const [showGhost, setShowGhost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState(null); // { id, x, y }
  const [hoverSlot, setHoverSlot] = useState(null);

  const boardRef = useRef(null);
  const completedRef = useRef(false);

  const boardPx = 360;
  const cellPx = boardPx / gridSize;
  const padPx = Math.round(cellPx * 0.28);

  useEffect(() => {
    completedRef.current = false;
    setLoading(true);
    setPlacedIds(new Set());
    setSelectedId(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/assets/jigsaw-travel-1.jpg';

    const generatePiecesFromSource = (sourceCanvas) => {
      const specs = buildEdgeMap(gridSize);
      const rendered = specs.map((spec) => {
        const cnv = document.createElement('canvas');
        const full = cellPx + padPx * 2;
        cnv.width = full;
        cnv.height = full;
        const ctx = cnv.getContext('2d');

        ctx.save();
        traceJigsawPath(ctx, padPx, padPx, cellPx, spec.edges);
        ctx.clip();
        ctx.drawImage(
          sourceCanvas,
          -spec.col * cellPx + padPx,
          -spec.row * cellPx + padPx,
          boardPx,
          boardPx
        );
        ctx.restore();

        // Crisp bevel stroke
        ctx.save();
        traceJigsawPath(ctx, padPx, padPx, cellPx, spec.edges);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();

        return {
          ...spec,
          dataUrl: cnv.toDataURL('image/png'),
        };
      });

      // Shuffle tray order
      const ids = rendered.map((p) => p.id);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }

      setPieces(rendered);
      setTrayOrder(ids);
      setLoading(false);
    };

    img.onload = () => {
      const off = document.createElement('canvas');
      off.width = boardPx;
      off.height = boardPx;
      const ctx = off.getContext('2d');
      // Center-crop square
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, boardPx, boardPx);
      generatePiecesFromSource(off);
    };

    img.onerror = () => {
      // Fallback vibrant Happy Vivu travel sunset canvas
      const off = document.createElement('canvas');
      off.width = boardPx;
      off.height = boardPx;
      const ctx = off.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, boardPx, boardPx);
      grad.addColorStop(0, '#0a1e47');
      grad.addColorStop(0.5, '#ff6b1a');
      grad.addColorStop(1, '#fbbf24');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, boardPx, boardPx);
      generatePiecesFromSource(off);
    };
  }, [gridSize, boardPx, cellPx, padPx]);

  const attemptPlace = useCallback(
    (pieceId, targetRow, targetCol) => {
      if (pieceId == null) return;
      const piece = pieces.find((p) => p.id === pieceId);
      if (!piece || placedIds.has(pieceId)) return;

      if (piece.row === targetRow && piece.col === targetCol) {
        sound.snap();
        const next = new Set(placedIds);
        next.add(pieceId);
        setPlacedIds(next);
        setSelectedId(null);

        const pct = Math.round((next.size / pieces.length) * 100);
        onProgress(pct);

        if (next.size === pieces.length && !completedRef.current) {
          completedRef.current = true;
          sound.roundWin();
          setTimeout(() => onComplete(), 450);
        }
      } else {
        sound.error();
        setWrongSlot(`${targetRow}-${targetCol}`);
        setTimeout(() => setWrongSlot(null), 320);
      }
    },
    [pieces, placedIds, onProgress, onComplete]
  );

  // Pointer drag handlers
  useEffect(() => {
    if (!dragging) return;

    const getSlotUnderPoint = (clientX, clientY) => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      const c = Math.min(gridSize - 1, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * gridSize)));
      const r = Math.min(gridSize - 1, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * gridSize)));
      return { r, c };
    };

    const onMove = (e) => {
      setDragging((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : null));
      setHoverSlot(getSlotUnderPoint(e.clientX, e.clientY));
    };

    const onUp = (e) => {
      const slot = getSlotUnderPoint(e.clientX, e.clientY);
      if (slot) {
        attemptPlace(dragging.id, slot.r, slot.c);
      }
      setDragging(null);
      setHoverSlot(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragging, gridSize, attemptPlace]);

  const shuffleTray = () => {
    sound.click();
    setTrayOrder((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  };

  const draggingPiece = dragging ? pieces.find((p) => p.id === dragging.id) : null;

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      {/* Square Board Frame */}
      <div
        ref={boardRef}
        style={{
          width: boardPx,
          height: boardPx,
          maxWidth: '92vw',
          maxHeight: '92vw',
          position: 'relative',
          borderRadius: 14,
          background: 'rgba(8, 20, 44, 0.92)',
          border: '2px solid rgba(56, 189, 248, 0.72)',
          boxShadow: '0 0 28px rgba(56, 189, 248, 0.24), 0 0 48px rgba(255, 107, 26, 0.14)',
          overflow: 'visible',
          touchAction: 'none',
        }}
      >
        {/* Optional Ghost Reference Image */}
        {showGhost && (
          <img
            src="/assets/jigsaw-travel-1.jpg"
            alt="Ảnh mẫu"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.26,
              borderRadius: 12,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Clickable Slot Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
            gridTemplateRows: `repeat(${gridSize}, 1fr)`,
          }}
        >
          {Array.from({ length: gridSize * gridSize }).map((_, idx) => {
            const r = Math.floor(idx / gridSize);
            const c = idx % gridSize;
            const key = `${r}-${c}`;
            const isHovered = hoverSlot && hoverSlot.r === r && hoverSlot.c === c;
            const isWrong = wrongSlot === key;
            const isPlaced = placedIds.has(idx);
            return (
              <div
                key={key}
                onClick={() => {
                  if (!isPlaced && selectedId != null) {
                    attemptPlace(selectedId, r, c);
                  }
                }}
                style={{
                  border: '1px dashed rgba(125, 165, 230, 0.14)',
                  background: isWrong
                    ? 'rgba(244, 63, 94, 0.35)'
                    : isHovered
                    ? 'rgba(255, 107, 26, 0.26)'
                    : !isPlaced && selectedId != null
                    ? 'rgba(56, 189, 248, 0.05)'
                    : 'transparent',
                  cursor: !isPlaced && selectedId != null ? 'pointer' : 'default',
                  transition: 'background 0.14s ease',
                }}
              />
            );
          })}
        </div>

        {/* Placed Interlocking Pieces */}
        {pieces.map((p) => {
          if (!placedIds.has(p.id)) return null;
          return (
            <img
              key={p.id}
              src={p.dataUrl}
              alt=""
              draggable={false}
              style={{
                position: 'absolute',
                left: p.col * cellPx - padPx,
                top: p.row * cellPx - padPx,
                width: cellPx + padPx * 2,
                height: cellPx + padPx * 2,
                pointerEvents: 'none',
                filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))',
              }}
            />
          );
        })}

        {loading && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.88rem',
            }}
          >
            Đang cắt mảnh ghép Happy Vivu...
          </div>
        )}
      </div>

      {/* Piece Tray */}
      <div
        style={{
          width: '100%',
          maxWidth: 640,
          padding: '14px 16px',
          borderRadius: 14,
          background: 'rgba(7, 17, 38, 0.85)',
          border: '1.5px solid rgba(56, 189, 248, 0.34)',
          display: 'grid',
          gridTemplateColumns: `repeat(${gridSize === 5 ? 7 : 6}, minmax(0, 1fr))`,
          gap: 8,
          alignItems: 'center',
          justifyItems: 'center',
          minHeight: 160,
        }}
      >
        {trayOrder.map((id) => {
          const piece = pieces.find((p) => p.id === id);
          if (!piece) return null;
          const isPlaced = placedIds.has(id);
          const isSelected = selectedId === id;
          const isDragging = dragging?.id === id;

          if (isPlaced) {
            return (
              <div
                key={id}
                style={{
                  width: 58,
                  height: 58,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: 'rgba(52, 211, 153, 0.35)',
                  }}
                />
              </div>
            );
          }

          return (
            <div
              key={id}
              onClick={() => {
                sound.click();
                setSelectedId((cur) => (cur === id ? null : id));
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                setSelectedId(id);
                setDragging({ id, x: e.clientX, y: e.clientY });
              }}
              style={{
                width: 68,
                height: 68,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 10,
                background: isSelected ? 'rgba(255, 107, 26, 0.24)' : 'transparent',
                border: isSelected ? '2px solid #ff8a3d' : '2px solid transparent',
                cursor: 'grab',
                opacity: isDragging ? 0.2 : 1,
                touchAction: 'none',
                transition: 'transform 0.14s ease, border-color 0.14s ease',
              }}
            >
              <img
                src={piece.dataUrl}
                alt=""
                draggable={false}
                style={{
                  width: 64,
                  height: 64,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.55))',
                  pointerEvents: 'none',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Bottom Utility Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span className="badge badge-orange mono">
          <Sparkles size={13} /> Đã ghép: {placedIds.size} / {pieces.length || gridSize * gridSize}
        </span>
        <button
          type="button"
          className={`btn btn-sm ${showGhost ? 'btn-orange' : 'btn-navy'}`}
          onClick={() => {
            sound.click();
            setShowGhost((v) => !v);
          }}
        >
          {showGhost ? <EyeOff size={14} /> : <Eye size={14} />}
          {showGhost ? 'Ẩn ảnh mẫu' : 'Xem ảnh mẫu'}
        </button>
        <button type="button" className="btn btn-navy btn-sm" onClick={shuffleTray}>
          <Shuffle size={14} /> Sắp lại khay
        </button>
      </div>

      {/* Floating Dragging Piece */}
      {dragging && draggingPiece && (
        <img
          src={draggingPiece.dataUrl}
          alt=""
          style={{
            position: 'fixed',
            left: dragging.x,
            top: dragging.y,
            width: cellPx + padPx * 2,
            height: cellPx + padPx * 2,
            transform: 'translate(-50%, -50%) scale(1.06)',
            pointerEvents: 'none',
            zIndex: 999,
            filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.75))',
          }}
        />
      )}
    </div>
  );
}
