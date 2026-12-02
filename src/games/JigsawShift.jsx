import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Eye, EyeOff, Shuffle, MapPin, Layers } from 'lucide-react';
import { sound } from '../utils/sound';

const LANDMARK_NAMES = [
  'Vịnh Hạ Long',
  'Phố Cổ Hội An',
  'Cầu Vàng Đà Nẵng',
  'Ruộng bậc thang Sa Pa',
  'Tràng An Ninh Bình',
  'TP. Hồ Chí Minh',
  'Hà Nội Cổ Kính',
  'Đà Lạt Mộng Mơ',
  'Phú Quốc Biển Xanh',
  'Cố Đô Huế',
];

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
    const dir = -top;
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
    const dir = right;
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
    const dir = bottom;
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
    const dir = -left;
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

function clampClusterToBoard(clusterEntries, dx, dy, boardPx, cellPx) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const item of clusterEntries) {
    const nx = item.x + dx;
    const ny = item.y + dy;
    if (nx < minX) minX = nx;
    if (ny < minY) minY = ny;
    if (nx + cellPx > maxX) maxX = nx + cellPx;
    if (ny + cellPx > maxY) maxY = ny + cellPx;
  }

  let adjX = dx;
  let adjY = dy;
  if (minX < 0) adjX -= minX;
  else if (maxX > boardPx) adjX -= maxX - boardPx;

  if (minY < 0) adjY -= minY;
  else if (maxY > boardPx) adjY -= maxY - boardPx;

  return { dx: adjX, dy: adjY };
}

export default function JigsawShift({
  gridSize = 8,
  imageIndex,
  imageName,
  onProgress,
  onComplete,
}) {
  const [resolvedIdx] = useState(() =>
    typeof imageIndex === 'number' ? imageIndex : Math.floor(Math.random() * LANDMARK_NAMES.length)
  );
  const effectiveIdx = typeof imageIndex === 'number' ? imageIndex : resolvedIdx;
  const landmarkLabel = imageName || LANDMARK_NAMES[effectiveIdx % LANDMARK_NAMES.length] || 'Việt Nam';

  const [pieces, setPieces] = useState([]);
  const [trayOrder, setTrayOrder] = useState([]);
  // boardPieces: { [pieceId]: { id, x, y, groupId, z } }
  const [boardPieces, setBoardPieces] = useState({});
  const [selectedTrayId, setSelectedTrayId] = useState(null);
  const [hoveredTrayId, setHoveredTrayId] = useState(null);
  const [hoveredGroupId, setHoveredGroupId] = useState(null);
  const [flashGroupId, setFlashGroupId] = useState(null);
  const [showGhost, setShowGhost] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(true);

  // Drag state: either dragging from tray or dragging a placed piece/cluster on board
  // { source: 'tray', pieceId, clientX, clientY }
  // OR { source: 'board', groupId, anchorPieceId, startClientX, startClientY, dx, dy }
  const [drag, setDrag] = useState(null);

  const boardRef = useRef(null);
  const trayRef = useRef(null);
  const zCounterRef = useRef(10);
  const completedRef = useRef(false);

  const boardPx = 440;
  const cellPx = boardPx / gridSize;
  const padPx = Math.round(cellPx * 0.27);
  const totalPieces = gridSize * gridSize;

  const pieceById = useMemo(() => {
    const map = {};
    for (const p of pieces) map[p.id] = p;
    return map;
  }, [pieces]);

  // Slice Vietnam landmark photo into interlocking jigsaw pieces on offscreen canvas
  useEffect(() => {
    completedRef.current = false;
    setLoading(true);
    setBoardPieces({});
    setSelectedTrayId(null);
    setHoveredGroupId(null);
    setHoveredTrayId(null);
    setDrag(null);
    zCounterRef.current = 10;

    let cancelled = false;
    const primaryUrl = `/api/jigsaw-image/${effectiveIdx}`;
    const fallbackUrl = '/assets/jigsaw-travel-1.jpg';

    const sliceFromCanvas = (sourceCanvas, usedUrl) => {
      if (cancelled) return;
      const specs = buildEdgeMap(gridSize);
      const full = Math.ceil(cellPx + padPx * 2);

      const rendered = specs.map((spec) => {
        const cnv = document.createElement('canvas');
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

        // Crisp subtle edge highlight so pieces stand out clearly on navy
        ctx.save();
        traceJigsawPath(ctx, padPx, padPx, cellPx, spec.edges);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        return {
          ...spec,
          dataUrl: cnv.toDataURL('image/png'),
        };
      });

      const ids = rendered.map((p) => p.id);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }

      setPreviewUrl(usedUrl);
      setPieces(rendered);
      setTrayOrder(ids);
      setLoading(false);
    };

    const loadImg = (url, isFallback = false) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const off = document.createElement('canvas');
        off.width = boardPx;
        off.height = boardPx;
        const ctx = off.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, boardPx, boardPx);
        sliceFromCanvas(off, url);
      };
      img.onerror = () => {
        if (!isFallback) {
          loadImg(fallbackUrl, true);
        } else {
          // Last-resort colorful gradient fallback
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
          sliceFromCanvas(off, '');
        }
      };
      img.src = url;
    };

    loadImg(primaryUrl, false);
    return () => {
      cancelled = true;
    };
  }, [gridSize, effectiveIdx, boardPx, cellPx, padPx]);

  // Compute progress & win state whenever boardPieces updates
  const evaluateProgress = useCallback(
    (nextBoard) => {
      const placed = Object.values(nextBoard);
      if (placed.length === 0) {
        onProgress(0);
        return;
      }
      const uniqueGroups = new Set(placed.map((p) => p.groupId));
      const merges = Math.max(0, placed.length - uniqueGroups.size);
      // Small credit for placing pieces + main weight for interlocking merges
      const mergePct = (merges / Math.max(1, totalPieces - 1)) * 92;
      const placePct = (placed.length / totalPieces) * 8;
      const isWon = placed.length === totalPieces && uniqueGroups.size === 1;
      const pct = isWon ? 100 : Math.min(99, Math.round(mergePct + placePct));
      onProgress(pct);

      if (isWon && !completedRef.current) {
        completedRef.current = true;
        sound.roundWin();
        setTimeout(() => onComplete(), 520);
      }
    },
    [totalPieces, onProgress, onComplete]
  );

  // Snap & merge an active cluster against board edges AND adjacent jigsaw neighbors
  const commitClusterAndSnap = useCallback(
    (baseBoard, activeGroupId) => {
      const next = {};
      for (const [k, v] of Object.entries(baseBoard)) {
        next[k] = { ...v };
      }

      const snapTol = Math.max(15, cellPx * 0.36);
      const edgeTol = Math.max(12, cellPx * 0.28);
      let didMerge = false;
      let curGroupId = activeGroupId;

      // 1. Subtle magnetic snap to outer board border if a border piece is near its edge
      const activeList = Object.values(next).filter((bp) => bp.groupId === curGroupId);
      let edgeShiftX = 0;
      let edgeShiftY = 0;
      for (const bp of activeList) {
        const meta = pieceById[bp.id];
        if (!meta) continue;
        if (meta.col === 0 && Math.abs(bp.x) <= edgeTol) edgeShiftX = -bp.x;
        else if (meta.col === gridSize - 1 && Math.abs(bp.x + cellPx - boardPx) <= edgeTol) {
          edgeShiftX = boardPx - cellPx - bp.x;
        }
        if (meta.row === 0 && Math.abs(bp.y) <= edgeTol) edgeShiftY = -bp.y;
        else if (meta.row === gridSize - 1 && Math.abs(bp.y + cellPx - boardPx) <= edgeTol) {
          edgeShiftY = boardPx - cellPx - bp.y;
        }
      }
      if (edgeShiftX !== 0 || edgeShiftY !== 0) {
        for (const bp of activeList) {
          bp.x += edgeShiftX;
          bp.y += edgeShiftY;
        }
      }

      // 2. Iteratively snap & merge with any adjacent orthogonal neighbor piece on the board
      let keepChecking = true;
      let safety = 0;
      while (keepChecking && safety < 24) {
        keepChecking = false;
        safety++;

        const myCluster = Object.values(next).filter((bp) => bp.groupId === curGroupId);

        for (const bp of myCluster) {
          const meta = pieceById[bp.id];
          if (!meta) continue;

          const neighborCoords = [
            [meta.row - 1, meta.col],
            [meta.row + 1, meta.col],
            [meta.row, meta.col - 1],
            [meta.row, meta.col + 1],
          ];

          for (const [nr, nc] of neighborCoords) {
            if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) continue;
            const nId = nr * gridSize + nc;
            const neighborBp = next[nId];
            if (!neighborBp || neighborBp.groupId === curGroupId) continue;

            // Exact position bp should occupy relative to neighborBp
            const expectedX = neighborBp.x + (meta.col - nc) * cellPx;
            const expectedY = neighborBp.y + (meta.row - nr) * cellPx;
            const dist = Math.hypot(bp.x - expectedX, bp.y - expectedY);

            if (dist <= snapTol) {
              const shiftX = expectedX - bp.x;
              const shiftY = expectedY - bp.y;
              const targetGroupId = neighborBp.groupId;

              // Shift myCluster cleanly onto neighborBp's frame & unify groupId
              const newZ = ++zCounterRef.current;
              for (const m of myCluster) {
                m.x += shiftX;
                m.y += shiftY;
                m.groupId = targetGroupId;
                m.z = newZ;
              }

              // Clamp merged cluster neatly inside board bounds
              const merged = Object.values(next).filter((x) => x.groupId === targetGroupId);
              const clamped = clampClusterToBoard(merged, 0, 0, boardPx, cellPx);
              for (const m of merged) {
                m.x += clamped.dx;
                m.y += clamped.dy;
                m.z = newZ;
              }

              curGroupId = targetGroupId;
              didMerge = true;
              keepChecking = true;
              break;
            }
          }
          if (keepChecking) break;
        }
      }

      // If all pieces are merged into 1 cluster, align flush to (0,0)
      const allPlaced = Object.values(next);
      const uniqueGroups = new Set(allPlaced.map((p) => p.groupId));
      if (allPlaced.length === totalPieces && uniqueGroups.size === 1) {
        for (const p of allPlaced) {
          const meta = pieceById[p.id];
          if (meta) {
            p.x = meta.col * cellPx;
            p.y = meta.row * cellPx;
          }
        }
      }

      if (didMerge) {
        sound.snap();
        setFlashGroupId(curGroupId);
        setTimeout(() => setFlashGroupId(null), 420);
      } else {
        sound.click();
      }

      evaluateProgress(next);
      return next;
    },
    [cellPx, boardPx, gridSize, pieceById, totalPieces, evaluateProgress]
  );

  // Place a tray piece at free (x, y) inside the board
  const placeTrayPieceAt = useCallback(
    (pieceId, rawX, rawY) => {
      if (pieceId == null || boardPieces[pieceId]) return;
      const x = Math.max(0, Math.min(boardPx - cellPx, rawX));
      const y = Math.max(0, Math.min(boardPx - cellPx, rawY));
      const groupId = `g-${pieceId}`;
      const z = ++zCounterRef.current;

      setBoardPieces((prev) => {
        if (prev[pieceId]) return prev;
        const withNew = {
          ...prev,
          [pieceId]: { id: pieceId, x, y, groupId, z },
        };
        return commitClusterAndSnap(withNew, groupId);
      });
      setSelectedTrayId(null);
    },
    [boardPieces, boardPx, cellPx, commitClusterAndSnap]
  );

  // Pointer drag lifecycle for both tray pieces and board clusters
  useEffect(() => {
    if (!drag) return;

    const onMove = (e) => {
      if (drag.source === 'tray') {
        setDrag((d) => (d ? { ...d, clientX: e.clientX, clientY: e.clientY } : null));
      } else if (drag.source === 'board') {
        const dx = e.clientX - drag.startClientX;
        const dy = e.clientY - drag.startClientY;
        setDrag((d) => (d ? { ...d, dx, dy, clientX: e.clientX, clientY: e.clientY } : null));
      }
    };

    const onUp = (e) => {
      const boardEl = boardRef.current;
      const trayEl = trayRef.current;

      if (drag.source === 'tray') {
        if (boardEl) {
          const rect = boardEl.getBoundingClientRect();
          if (
            e.clientX >= rect.left - 18 &&
            e.clientX <= rect.right + 18 &&
            e.clientY >= rect.top - 18 &&
            e.clientY <= rect.bottom + 18
          ) {
            const scale = boardPx / rect.width;
            const localX = (e.clientX - rect.left) * scale - cellPx / 2;
            const localY = (e.clientY - rect.top) * scale - cellPx / 2;
            placeTrayPieceAt(drag.pieceId, localX, localY);
          }
        }
      } else if (drag.source === 'board') {
        const boardRect = boardEl?.getBoundingClientRect();
        const scale = boardRect ? boardPx / boardRect.width : 1;
        const rawDx = (e.clientX - drag.startClientX) * scale;
        const rawDy = (e.clientY - drag.startClientY) * scale;

        // Check if user dragged a single unmerged piece back down into the tray
        const trayRect = trayEl?.getBoundingClientRect();
        const droppedOnTray =
          trayRect &&
          e.clientX >= trayRect.left &&
          e.clientX <= trayRect.right &&
          e.clientY >= trayRect.top &&
          e.clientY <= trayRect.bottom;

        setBoardPieces((prev) => {
          const cluster = Object.values(prev).filter((bp) => bp.groupId === drag.groupId);
          if (cluster.length === 0) return prev;

          if (droppedOnTray && cluster.length === 1) {
            sound.click();
            const copy = { ...prev };
            delete copy[cluster[0].id];
            evaluateProgress(copy);
            return copy;
          }

          if (Math.abs(rawDx) < 1 && Math.abs(rawDy) < 1) {
            return prev;
          }

          const clamped = clampClusterToBoard(cluster, rawDx, rawDy, boardPx, cellPx);
          const moved = { ...prev };
          const newZ = ++zCounterRef.current;
          for (const bp of cluster) {
            moved[bp.id] = {
              ...bp,
              x: bp.x + clamped.dx,
              y: bp.y + clamped.dy,
              z: newZ,
            };
          }
          return commitClusterAndSnap(moved, drag.groupId);
        });
      }

      setDrag(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, boardPx, cellPx, placeTrayPieceAt, commitClusterAndSnap, evaluateProgress]);

  const handleBoardClick = (e) => {
    if (selectedTrayId == null || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const scale = boardPx / rect.width;
    const localX = (e.clientX - rect.left) * scale - cellPx / 2;
    const localY = (e.clientY - rect.top) * scale - cellPx / 2;
    placeTrayPieceAt(selectedTrayId, localX, localY);
  };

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

  const returnLoosePieces = () => {
    sound.click();
    setBoardPieces((prev) => {
      // Keep clusters of size >= 2, return solo pieces back to tray
      const counts = {};
      Object.values(prev).forEach((bp) => {
        counts[bp.groupId] = (counts[bp.groupId] || 0) + 1;
      });
      const next = {};
      Object.entries(prev).forEach(([id, bp]) => {
        if (counts[bp.groupId] >= 2) next[id] = bp;
      });
      evaluateProgress(next);
      return next;
    });
  };

  const boardList = Object.values(boardPieces);
  const clusterCount = new Set(boardList.map((p) => p.groupId)).size;
  const mergedConnections = Math.max(0, boardList.length - clusterCount);
  const draggingTrayPiece = drag?.source === 'tray' ? pieceById[drag.pieceId] : null;
  const trayCols = gridSize >= 10 ? 12 : 10;
  const trayThumbPx = gridSize >= 10 ? 44 : 52;

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      {/* Clean Smooth Square Board Frame — NO dashed grid squares */}
      <div
        ref={boardRef}
        onClick={handleBoardClick}
        style={{
          width: boardPx,
          height: boardPx,
          maxWidth: '92vw',
          maxHeight: '92vw',
          position: 'relative',
          borderRadius: 12,
          background: 'rgba(17, 34, 62, 0.94)',
          border: '2px solid rgba(56, 189, 248, 0.78)',
          boxShadow: '0 0 28px rgba(56, 189, 248, 0.24), inset 0 0 36px rgba(4, 10, 24, 0.5)',
          overflow: 'visible',
          touchAction: 'none',
          cursor: selectedTrayId != null ? 'crosshair' : 'default',
        }}
      >
        {/* Optional Ghost Reference Image */}
        {showGhost && previewUrl && (
          <img
            src={previewUrl}
            alt={landmarkLabel}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.28,
              borderRadius: 10,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Freely Positioned Pieces & Merged Clusters on Board */}
        {boardList.map((bp) => {
          const piece = pieceById[bp.id];
          if (!piece) return null;

          const isDraggingGroup = drag?.source === 'board' && drag.groupId === bp.groupId;
          const isHoveredGroup = hoveredGroupId === bp.groupId;
          const isFlashing = flashGroupId === bp.groupId;

          const boardRect = boardRef.current?.getBoundingClientRect();
          const scale = boardRect ? boardPx / boardRect.width : 1;
          const offsetX = isDraggingGroup ? drag.dx * scale : 0;
          const offsetY = isDraggingGroup ? drag.dy * scale : 0;

          let filterVal = 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))';
          if (isFlashing) {
            filterVal =
              'drop-shadow(0 0 10px rgba(255, 138, 61, 0.95)) drop-shadow(0 0 4px rgba(255, 255, 255, 0.9)) brightness(1.14)';
          } else if (isDraggingGroup) {
            filterVal =
              'drop-shadow(0 8px 16px rgba(0,0,0,0.65)) drop-shadow(0 0 7px rgba(56, 189, 248, 0.9)) brightness(1.08)';
          } else if (isHoveredGroup) {
            filterVal =
              'drop-shadow(0 0 7px rgba(56, 189, 248, 0.92)) drop-shadow(0 0 2px rgba(255, 255, 255, 0.72)) brightness(1.09)';
          }

          return (
            <img
              key={bp.id}
              src={piece.dataUrl}
              alt=""
              draggable={false}
              onMouseEnter={() => setHoveredGroupId(bp.groupId)}
              onMouseLeave={() => setHoveredGroupId((cur) => (cur === bp.groupId ? null : cur))}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                setSelectedTrayId(null);
                setDrag({
                  source: 'board',
                  groupId: bp.groupId,
                  anchorPieceId: bp.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  dx: 0,
                  dy: 0,
                });
              }}
              style={{
                position: 'absolute',
                left: bp.x - padPx + offsetX,
                top: bp.y - padPx + offsetY,
                width: cellPx + padPx * 2,
                height: cellPx + padPx * 2,
                zIndex: isDraggingGroup ? 500 : isHoveredGroup ? bp.z + 200 : bp.z,
                cursor: isDraggingGroup ? 'grabbing' : 'grab',
                filter: filterVal,
                transition: isDraggingGroup ? 'none' : 'filter 0.14s ease',
                userSelect: 'none',
                touchAction: 'none',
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
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              color: 'var(--text-muted)',
              fontSize: '0.86rem',
            }}
          >
            <span>Đang tải & cắt {totalPieces} mảnh ghép ({landmarkLabel})...</span>
          </div>
        )}
      </div>

      {/* Piece Tray */}
      <div
        ref={trayRef}
        style={{
          width: '100%',
          maxWidth: 680,
          maxHeight: 248,
          overflowY: 'auto',
          padding: '12px 14px',
          borderRadius: 14,
          background: 'rgba(11, 24, 48, 0.9)',
          border: '1.5px solid rgba(56, 189, 248, 0.36)',
          display: 'grid',
          gridTemplateColumns: `repeat(${trayCols}, minmax(0, 1fr))`,
          gap: 6,
          alignItems: 'center',
          justifyItems: 'center',
        }}
      >
        {trayOrder.map((id) => {
          const piece = pieceById[id];
          if (!piece) return null;
          const isOnBoard = Boolean(boardPieces[id]);
          const isSelected = selectedTrayId === id;
          const isHovered = hoveredTrayId === id;
          const isDragging = drag?.source === 'tray' && drag.pieceId === id;

          if (isOnBoard) {
            return (
              <div
                key={id}
                style={{
                  width: trayThumbPx,
                  height: trayThumbPx,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: 'rgba(148, 163, 184, 0.25)',
                  }}
                />
              </div>
            );
          }

          return (
            <div
              key={id}
              onMouseEnter={() => setHoveredTrayId(id)}
              onMouseLeave={() => setHoveredTrayId((cur) => (cur === id ? null : cur))}
              onClick={() => {
                sound.click();
                setSelectedTrayId((cur) => (cur === id ? null : id));
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                setSelectedTrayId(id);
                setDrag({
                  source: 'tray',
                  pieceId: id,
                  clientX: e.clientX,
                  clientY: e.clientY,
                });
              }}
              style={{
                width: trayThumbPx,
                height: trayThumbPx,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
                background: isSelected ? 'rgba(56, 189, 248, 0.22)' : 'transparent',
                border: isSelected ? '1.5px solid #38bdf8' : '1.5px solid transparent',
                cursor: 'grab',
                opacity: isDragging ? 0.18 : 1,
                touchAction: 'none',
                transition: 'transform 0.14s ease, filter 0.14s ease',
                transform: isHovered ? 'scale(1.12)' : 'scale(1)',
              }}
            >
              <img
                src={piece.dataUrl}
                alt=""
                draggable={false}
                style={{
                  width: trayThumbPx - 2,
                  height: trayThumbPx - 2,
                  objectFit: 'contain',
                  filter: isHovered || isSelected
                    ? 'drop-shadow(0 0 7px rgba(56, 189, 248, 0.92)) brightness(1.12)'
                    : 'drop-shadow(0 3px 6px rgba(0,0,0,0.55))',
                  pointerEvents: 'none',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Bottom Utility Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span className="badge badge-cyan" style={{ fontSize: '0.73rem' }}>
          <MapPin size={12} /> {landmarkLabel} ({gridSize}×{gridSize})
        </span>
        <span className="badge badge-orange mono" style={{ fontSize: '0.73rem' }}>
          <Layers size={12} /> Khớp nối: {mergedConnections} / {totalPieces - 1}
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
        {boardList.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={returnLoosePieces}>
            Cất mảnh lẻ
          </button>
        )}
      </div>

      {/* Floating Dragging Piece (from Tray) */}
      {drag?.source === 'tray' && draggingTrayPiece && (
        <img
          src={draggingTrayPiece.dataUrl}
          alt=""
          style={{
            position: 'fixed',
            left: drag.clientX,
            top: drag.clientY,
            width: cellPx + padPx * 2,
            height: cellPx + padPx * 2,
            transform: 'translate(-50%, -50%) scale(1.06)',
            pointerEvents: 'none',
            zIndex: 999,
            filter: 'drop-shadow(0 10px 22px rgba(0,0,0,0.7)) drop-shadow(0 0 8px rgba(56, 189, 248, 0.9))',
          }}
        />
      )}
    </div>
  );
}
