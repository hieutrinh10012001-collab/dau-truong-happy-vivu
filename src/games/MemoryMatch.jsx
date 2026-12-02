import React, { useState, useEffect, useRef } from 'react';
import {
  Star,
  ShieldCheck,
  Eye,
  Trophy,
  Rocket,
  Crown,
  Hexagon,
  Gem,
  Snowflake,
  Moon,
  Plus,
  Zap,
  Triangle,
  Square,
  Clover,
  Compass,
  Plane,
  Anchor,
  Flame,
  Sun,
} from 'lucide-react';
import { sound } from '../utils/sound';

const SYMBOL_POOL = [
  { key: 'star', Icon: Star, color: '#fbbf24' },
  { key: 'shield', Icon: ShieldCheck, color: '#a78bfa' },
  { key: 'eye', Icon: Eye, color: '#38bdf8' },
  { key: 'trophy', Icon: Trophy, color: '#facc15' },
  { key: 'rocket', Icon: Rocket, color: '#fb7185' },
  { key: 'crown', Icon: Crown, color: '#ff8a3d' },
  { key: 'hex', Icon: Hexagon, color: '#22d3ee' },
  { key: 'gem', Icon: Gem, color: '#60a5fa' },
  { key: 'snow', Icon: Snowflake, color: '#7dd3fc' },
  { key: 'moon', Icon: Moon, color: '#fde047' },
  { key: 'plus', Icon: Plus, color: '#c084fc' },
  { key: 'zap', Icon: Zap, color: '#facc15' },
  { key: 'tri', Icon: Triangle, color: '#fb7185' },
  { key: 'sq', Icon: Square, color: '#34d399' },
  { key: 'clover', Icon: Clover, color: '#4ade80' },
  { key: 'compass', Icon: Compass, color: '#ff9c59' },
  { key: 'plane', Icon: Plane, color: '#ff6b1a' },
  { key: 'anchor', Icon: Anchor, color: '#818cf8' },
  { key: 'flame', Icon: Flame, color: '#f97316' },
  { key: 'sun', Icon: Sun, color: '#fbbf24' },
];

function createDeck(pairCount) {
  const chosen = SYMBOL_POOL.slice(0, pairCount);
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

export default function MemoryMatch({ pairCount = 20, onProgress, onComplete }) {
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
  }, [pairCount]);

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
          setTimeout(() => onComplete(), 520);
        }
      } else {
        lockRef.current = true;
        setMismatchPair([firstIdx, secondIdx]);
        setTimeout(() => {
          setFlipped([]);
          setMismatchPair([]);
          lockRef.current = false;
        }, 620);
      }
    }
  };

  const cols = pairCount === 20 ? 8 : 6;

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <div
        className="memory-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {deck.map((card, idx) => {
          const isMatched = matchedKeys.has(card.key);
          const isFlipped = isMatched || flipped.includes(idx);
          const isMismatch = mismatchPair.includes(idx);
          const IconComp = card.Icon;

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
                      gap: 4,
                      opacity: 0.72,
                    }}
                  >
                    <div
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: '50%',
                        border: '1.8px solid #38bdf8',
                      }}
                    />
                    <div
                      style={{
                        width: 0,
                        height: 0,
                        borderLeft: '6px solid transparent',
                        borderRight: '6px solid transparent',
                        borderBottom: '10px solid #ff6b1a',
                      }}
                    />
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        border: '1.8px solid #34d399',
                        borderRadius: 2,
                      }}
                    />
                  </div>
                </div>

                {/* Front Face: Neon Symbol */}
                <div className="memory-face memory-front">
                  <IconComp
                    size={pairCount === 20 ? 28 : 34}
                    color={card.color}
                    strokeWidth={2.2}
                    style={{ filter: `drop-shadow(0 0 8px ${card.color}88)` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Match Counter */}
      <div className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', gap: 16 }}>
        <span>
          Đã ghép: <strong style={{ color: '#34d399' }}>{matchedKeys.size}/{pairCount}</strong> cặp
        </span>
        <span>
          Lượt lật: <strong style={{ color: '#ffb067' }}>{attempts}</strong>
        </span>
      </div>
    </div>
  );
}
