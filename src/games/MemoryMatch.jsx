import React, { useState, useEffect, useRef } from 'react';
import { sound } from '../utils/sound';

const SYMBOL_POOL = [
  { key: 'heart', glyph: '❤️', glow: '#fb7185' },
  { key: 'star', glyph: '⭐', glow: '#fbbf24' },
  { key: 'trophy', glyph: '🏆', glow: '#facc15' },
  { key: 'hourglass', glyph: '⏳', glow: '#38bdf8' },
  { key: 'clover', glyph: '🍀', glow: '#4ade80' },
  { key: 'shield', glyph: '🛡️', glow: '#60a5fa' },
  { key: 'crown', glyph: '👑', glow: '#ff8a3d' },
  { key: 'anchor', glyph: '⚓', glow: '#22d3ee' },
  { key: 'gift', glyph: '🎁', glow: '#f43f5e' },
  { key: 'fire', glyph: '🔥', glow: '#ff6b1a' },
  { key: 'snow', glyph: '❄️', glow: '#7dd3fc' },
  { key: 'rocket', glyph: '🚀', glow: '#fb7185' },
  { key: 'zap', glyph: '⚡', glow: '#fde047' },
  { key: 'music', glyph: '🎵', glow: '#c084fc' },
  { key: 'key', glyph: '🔑', glow: '#fbbf24' },
  { key: 'moon', glyph: '🌙', glow: '#fde047' },
  { key: 'gem', glyph: '💎', glow: '#38bdf8' },
  { key: 'bomb', glyph: '💣', glow: '#94a3b8' },
  { key: 'sun', glyph: '☀️', glow: '#ff8a3d' },
  { key: 'gamepad', glyph: '🎮', glow: '#818cf8' },
];

function createDeck(pairCount) {
  const chosen = SYMBOL_POOL.slice(0, Math.min(SYMBOL_POOL.length, pairCount));
  const deck = [];
  chosen.forEach((sym, i) => {
    deck.push({ uid: `${sym.key}-a-${i}`, ...sym });
    deck.push({ uid: `${sym.key}-b-${i}`, ...sym });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function getColsForPairs(pairCount) {
  if (pairCount <= 8) return 4;  // 4x4
  if (pairCount === 10) return 5; // 5x4
  if (pairCount === 12) return 6; // 6x4
  if (pairCount === 18) return 6; // 6x6
  return 8;                       // 8x5 (20 pairs)
}

export default function MemoryMatch({ pairCount = 8, onProgress, onComplete }) {
  const [deck, setDeck] = useState(() => createDeck(pairCount));
  const [flipped, setFlipped] = useState([]);
  const [matchedKeys, setMatchedKeys] = useState(new Set());
  const [mismatchPair, setMismatchPair] = useState([]);
  const [attempts, setAttempts] = useState(0);
  const lockRef = useRef(false);
  const completedRef = useRef(false);

  useEffect(() => {
    setDeck(createDeck(pairCount));
    setFlipped([]);
    setMatchedKeys(new Set());
    setMismatchPair([]);
    setAttempts(0);
    lockRef.current = false;
    completedRef.current = false;
    onProgress(0);
  }, [pairCount, onProgress]);

  const handleCardClick = (index) => {
    if (lockRef.current || completedRef.current) return;
    const card = deck[index];
    if (!card) return;
    if (matchedKeys.has(card.key) || flipped.includes(index)) return;

    sound.flip();
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setAttempts((a) => a + 1);
      const [firstIdx, secondIdx] = nextFlipped;
      const firstCard = deck[firstIdx];
      const secondCard = deck[secondIdx];

      if (firstCard.key === secondCard.key) {
        sound.match();
        const nextMatched = new Set(matchedKeys);
        nextMatched.add(firstCard.key);
        setMatchedKeys(nextMatched);
        setFlipped([]);

        const pct = Math.round((nextMatched.size / pairCount) * 100);
        onProgress(pct);

        if (nextMatched.size === pairCount && !completedRef.current) {
          completedRef.current = true;
          sound.roundWin();
          setTimeout(() => onComplete(), 480);
        }
      } else {
        lockRef.current = true;
        setMismatchPair([firstIdx, secondIdx]);
        setTimeout(() => {
          setFlipped([]);
          setMismatchPair([]);
          lockRef.current = false;
        }, 580);
      }
    }
  };

  const cols = getColsForPairs(pairCount);
  const maxW = cols === 4 ? 460 : cols <= 6 ? 600 : 740;
  const pct = Math.round((matchedKeys.size / Math.max(1, pairCount)) * 100);

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      {/* Top Board HUD Strip (matches screenshots 2 & 6) */}
      <div
        style={{
          width: '100%',
          maxWidth: maxW,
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
          ⚡ Cặp: <strong style={{ color: '#fff' }}>{matchedKeys.size}</strong>/{pairCount}
        </span>
        <span className="mono" style={{ color: 'var(--text-secondary)' }}>
          Lượt lật: {attempts}
        </span>
        <span className="mono" style={{ color: '#34d399' }}>
          Tiến độ: {pct}%
        </span>
      </div>

      {/* Card Grid */}
      <div
        className="memory-grid"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          maxWidth: maxW,
          gap: cols === 4 ? 12 : 8,
        }}
      >
        {deck.map((card, idx) => {
          const isMatched = matchedKeys.has(card.key);
          const isFlipped = isMatched || flipped.includes(idx);
          const isMismatch = mismatchPair.includes(idx);

          return (
            <div
              key={card.uid}
              className={`memory-card ${isFlipped ? 'flipped' : ''} ${isMatched ? 'matched' : ''} ${
                isMismatch ? 'mismatch' : ''
              }`}
              onClick={() => handleCardClick(idx)}
            >
              <div className="memory-card-inner">
                {/* Back Face: Geometric O / Triangle / Square stack */}
                <div className="memory-face memory-back">
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: cols === 4 ? 6 : 4,
                      opacity: 0.8,
                    }}
                  >
                    <div
                      style={{
                        width: cols === 4 ? 14 : 11,
                        height: cols === 4 ? 14 : 11,
                        borderRadius: '50%',
                        border: '2px solid #38bdf8',
                      }}
                    />
                    <div
                      style={{
                        width: 0,
                        height: 0,
                        borderLeft: cols === 4 ? '7px solid transparent' : '6px solid transparent',
                        borderRight: cols === 4 ? '7px solid transparent' : '6px solid transparent',
                        borderBottom: cols === 4 ? '12px solid #ff6b1a' : '10px solid #ff6b1a',
                      }}
                    />
                    <div
                      style={{
                        width: cols === 4 ? 13 : 10,
                        height: cols === 4 ? 13 : 10,
                        border: '2px solid #34d399',
                        borderRadius: 2,
                      }}
                    />
                  </div>
                </div>

                {/* Front Face: Crisp Colorful Emblem */}
                <div className="memory-face memory-front">
                  <span
                    style={{
                      fontSize: cols === 4 ? '2.4rem' : cols <= 6 ? '2rem' : '1.75rem',
                      lineHeight: 1,
                      filter: `drop-shadow(0 0 10px ${card.glow}88)`,
                    }}
                  >
                    {card.glyph}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
