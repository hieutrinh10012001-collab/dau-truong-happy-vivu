import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Flame, ArrowDown, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

const W = 760;
const H = 470;
const GROUND_Y = 128;
const ORIGIN_X = W / 2;
const ORIGIN_Y = 104;

function spawnMineItems({ enableDiamonds, enablePigs, enableTnt }) {
  const items = [];
  let idCounter = 1;

  const overlaps = (x, y, r) =>
    items.some((it) => Math.hypot(it.x - x, it.y - y) < it.r + r + 14);

  const place = (spec, minY = GROUND_Y + 46, maxY = H - 36) => {
    for (let att = 0; att < 50; att++) {
      const x = 58 + Math.random() * (W - 116);
      const y = minY + Math.random() * (maxY - minY);
      if (!overlaps(x, y, spec.r)) {
        items.push({ id: idCounter++, x, y, ...spec });
        return true;
      }
    }
    return false;
  };

  // Large Gold Nuggets ($500)
  for (let i = 0; i < 3; i++) {
    place({ type: 'gold', size: 'lg', r: 30, value: 500, weight: 3.4 }, GROUND_Y + 150, H - 42);
  }
  // Medium Gold Nuggets ($250)
  for (let i = 0; i < 4; i++) {
    place({ type: 'gold', size: 'md', r: 21, value: 250, weight: 2.1 }, GROUND_Y + 80, H - 45);
  }
  // Small Gold Nuggets ($100)
  for (let i = 0; i < 5; i++) {
    place({ type: 'gold', size: 'sm', r: 13, value: 100, weight: 1.2 }, GROUND_Y + 50, H - 60);
  }
  // Heavy Rocks ($25-$45)
  for (let i = 0; i < 4; i++) {
    place({ type: 'rock', r: 23 + Math.floor(Math.random() * 7), value: 30, weight: 4.1 }, GROUND_Y + 75, H - 50);
  }
  // Mystery Bags (?)
  for (let i = 0; i < 2; i++) {
    place({ type: 'bag', r: 19, value: 0, weight: 1.5 }, GROUND_Y + 110, H - 45);
  }

  // Option: Kim cương (Sparkling Diamonds!)
  if (enableDiamonds) {
    const gemColors = [
      { color: '#22d3ee', value: 650 },
      { color: '#f43f5e', value: 750 },
      { color: '#a855f7', value: 700 },
      { color: '#fbbf24', value: 800 },
    ];
    for (let i = 0; i < 4; i++) {
      const g = gemColors[i % gemColors.length];
      place({ type: 'diamond', r: 14, value: g.value, weight: 1.0, gemColor: g.color }, GROUND_Y + 115, H - 38);
    }
  }

  // Option: Thuốc nổ TNT barrels underground
  if (enableTnt) {
    for (let i = 0; i < 2; i++) {
      place({ type: 'tnt', r: 22, value: 10, weight: 1.4 }, GROUND_Y + 85, H - 70);
    }
  }

  // Option: Lợn chạy (Underground running pigs — some carrying diamonds!)
  if (enablePigs) {
    const lanes = [GROUND_Y + 78, GROUND_Y + 195, GROUND_Y + 290];
    lanes.forEach((ly, idx) => {
      const hasDiamond = enableDiamonds && idx % 2 === 1;
      items.push({
        id: idCounter++,
        type: 'pig',
        x: 90 + Math.random() * (W - 180),
        y: ly,
        r: 19,
        vx: (idx % 2 === 0 ? 1 : -1) * (1.25 + Math.random() * 0.65),
        hasDiamond,
        value: hasDiamond ? 680 : 120,
        weight: 1.15,
        stepPhase: Math.random() * Math.PI * 2,
      });
    });
  }

  return items;
}

export default function GoldMiner({
  targetScore = 1200,
  enableDiamonds = true,
  enablePigs = true,
  enableTnt = true,
  onProgress,
  onComplete,
}) {
  const canvasRef = useRef(null);
  const logoImgRef = useRef(null);
  const [hud, setHud] = useState({
    score: 0,
    dynamite: enableTnt ? 3 : 0,
    strengthSec: 0,
    reelingHeavy: false,
  });

  const stRef = useRef({
    items: [],
    angle: 0,
    angleDir: 1,
    ropeLen: 36,
    phase: 'swing', // 'swing' | 'extend' | 'retract'
    caught: null,
    score: 0,
    dynamite: enableTnt ? 3 : 0,
    strengthUntil: 0,
    popups: [],
    explosions: [],
    finished: false,
  });

  // Preload Happy Vivu winged mark for the miner's orange uniform shirt!
  useEffect(() => {
    const img = new Image();
    img.src = '/assets/happy-vivu-mark.png';
    img.onload = () => {
      logoImgRef.current = img;
    };
  }, []);

  const syncHud = useCallback(() => {
    const st = stRef.current;
    setHud({
      score: st.score,
      dynamite: st.dynamite,
      strengthSec: Math.max(0, Math.ceil((st.strengthUntil - Date.now()) / 1000)),
      reelingHeavy: st.phase === 'retract' && Boolean(st.caught),
    });
  }, []);

  const addScore = useCallback(
    (pts, x, y, label = null, color = '#fde047') => {
      const st = stRef.current;
      st.score = Math.max(0, st.score + pts);
      st.popups.push({
        x,
        y,
        text: label || `+${pts}$`,
        color,
        life: 1,
      });
      const pct = Math.min(100, Math.round((st.score / Math.max(1, targetScore)) * 100));
      onProgress(pct);
      syncHud();

      if (st.score >= targetScore && !st.finished) {
        st.finished = true;
        sound.roundWin();
        setTimeout(() => onComplete(), 520);
      }
    },
    [targetScore, onProgress, onComplete, syncHud]
  );

  const dropClaw = useCallback(() => {
    const st = stRef.current;
    if (st.finished || st.phase !== 'swing') return;
    sound.click();
    st.phase = 'extend';
  }, []);

  const throwDynamite = useCallback(() => {
    const st = stRef.current;
    if (!enableTnt || st.finished || st.dynamite <= 0) return;
    if (st.phase !== 'retract' || !st.caught) return;

    st.dynamite -= 1;
    const tipX = ORIGIN_X + Math.sin(st.angle) * st.ropeLen;
    const tipY = ORIGIN_Y + Math.cos(st.angle) * st.ropeLen;
    sound.explosion();
    st.explosions.push({ x: tipX, y: tipY, r: 10, maxR: 76, life: 1 });
    st.popups.push({ x: tipX, y: tipY - 12, text: '💥 PHÁ ĐÁ!', color: '#ff8a3d', life: 1 });
    st.caught = null;
    syncHud();
  }, [enableTnt, syncHud]);

  // Initialize mine & main 60fps Canvas Loop
  useEffect(() => {
    const st = stRef.current;
    st.items = spawnMineItems({ enableDiamonds, enablePigs, enableTnt });
    st.angle = 0;
    st.angleDir = 1;
    st.ropeLen = 36;
    st.phase = 'swing';
    st.caught = null;
    st.score = 0;
    st.dynamite = enableTnt ? 3 : 0;
    st.strengthUntil = 0;
    st.popups = [];
    st.explosions = [];
    st.finished = false;
    onProgress(0);
    syncHud();

    const onKeyDown = (e) => {
      if (e.key === 'ArrowDown' || e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        dropClaw();
      } else if (e.key === 'ArrowUp' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        throwDynamite();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const drawGoldNugget = (ctx, it) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      const grad = ctx.createRadialGradient(-it.r * 0.3, -it.r * 0.3, 2, 0, 0, it.r);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#f59e0b');
      grad.addColorStop(1, '#92400e');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-it.r * 0.85, -it.r * 0.25);
      ctx.lineTo(-it.r * 0.35, -it.r * 0.88);
      ctx.lineTo(it.r * 0.52, -it.r * 0.78);
      ctx.lineTo(it.r * 0.92, -it.r * 0.08);
      ctx.lineTo(it.r * 0.65, it.r * 0.78);
      ctx.lineTo(-it.r * 0.48, it.r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Shimmer facet
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-it.r * 0.25, -it.r * 0.35, it.r * 0.26, it.r * 0.14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawRock = (ctx, it) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      const grad = ctx.createRadialGradient(-it.r * 0.25, -it.r * 0.25, 2, 0, 0, it.r);
      grad.addColorStop(0, '#cbd5e1');
      grad.addColorStop(0.6, '#64748b');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-it.r * 0.88, 0);
      ctx.lineTo(-it.r * 0.45, -it.r * 0.82);
      ctx.lineTo(it.r * 0.48, -it.r * 0.75);
      ctx.lineTo(it.r * 0.9, it.r * 0.1);
      ctx.lineTo(it.r * 0.42, it.r * 0.82);
      ctx.lineTo(-it.r * 0.55, it.r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    };

    const drawDiamond = (ctx, it, time) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      const pulse = 0.85 + Math.sin(time * 0.008 + it.id) * 0.15;
      ctx.shadowColor = it.gemColor;
      ctx.shadowBlur = 14 * pulse;
      ctx.fillStyle = it.gemColor;
      ctx.beginPath();
      ctx.moveTo(0, -it.r * 1.05);
      ctx.lineTo(it.r * 0.95, -it.r * 0.15);
      ctx.lineTo(0, it.r * 1.05);
      ctx.lineTo(-it.r * 0.95, -it.r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.moveTo(0, -it.r * 0.85);
      ctx.lineTo(it.r * 0.42, -it.r * 0.15);
      ctx.lineTo(-it.r * 0.42, -it.r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawBag = (ctx, it) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.fillStyle = '#e6b87d';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 4, it.r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tied top neck
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-7, -it.r * 0.95, 14, 7);
      ctx.fillStyle = '#7c2d12';
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 5);
      ctx.restore();
    };

    const drawTnt = (ctx, it) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-18, -22, 36, 44, 7);
      ctx.fill();
      ctx.stroke();
      // Metal bands
      ctx.fillStyle = '#475569';
      ctx.fillRect(-18, -14, 36, 4);
      ctx.fillRect(-18, 10, 36, 4);
      // White TNT label
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-14, -7, 28, 14);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
      ctx.restore();
    };

    const drawPig = (ctx, it, time) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      const facing = it.vx >= 0 ? 1 : -1;
      ctx.scale(facing, 1);
      const bob = Math.sin(time * 0.015 + it.stepPhase) * 2.5;
      ctx.translate(0, bob);

      // Cute body
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Snout
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(17, 1, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ear
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.ellipse(6, -11, 5, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(10, -3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Tiny animated legs
      const legOff = Math.sin(time * 0.025 + it.stepPhase) * 3;
      ctx.fillStyle = '#be185d';
      ctx.fillRect(-10 + legOff, 10, 4, 6);
      ctx.fillRect(4 - legOff, 10, 4, 6);

      // Carrying sparkling diamond!
      if (it.hasDiamond) {
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#38e8ff';
        ctx.beginPath();
        ctx.moveTo(24, -7);
        ctx.lineTo(31, 0);
        ctx.lineTo(24, 7);
        ctx.lineTo(17, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const drawHappyVivuMiner = (ctx, time) => {
      ctx.save();
      ctx.translate(ORIGIN_X, GROUND_Y);

      // Miner character torso wearing HAPPY VIVU ORANGE UNIFORM SHIRT!
      // Orange shirt body
      ctx.fillStyle = '#ff6b1a';
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-22, -56, 44, 34, 8);
      ctx.fill();
      ctx.stroke();

      // Navy collar V-trim
      ctx.fillStyle = '#0b1b3a';
      ctx.beginPath();
      ctx.moveTo(-8, -56);
      ctx.lineTo(8, -56);
      ctx.lineTo(0, -47);
      ctx.closePath();
      ctx.fill();

      // Real white winged HAPPY VIVU logo on the orange uniform chest!
      if (logoImgRef.current) {
        ctx.drawImage(logoImgRef.current, -13, -48, 26, 11);
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 6.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HAPPY VIVU', 0, -30);

      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -68, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Happy eyes & smile
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-4.5, -69, 1.8, 0, Math.PI * 2);
      ctx.arc(4.5, -69, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -66, 4.5, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Orange safety helmet with glowing headlamp!
      ctx.fillStyle = '#ff6b1a';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -72, 14, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-16, -73, 32, 3.5);
      // Glowing headlamp
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, -78, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Wooden Mining Cart in front of lower torso
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-34, -28);
      ctx.lineTo(34, -28);
      ctx.lineTo(26, -6);
      ctx.lineTo(-26, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cart metal wheel & crank
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-18, -5, 6, 0, Math.PI * 2);
      ctx.arc(18, -5, 6, 0, Math.PI * 2);
      ctx.fill();

      // Winch pulley spool at (0, -24)
      const spin = stRef.current.phase === 'retract' ? time * 0.015 : 0;
      ctx.save();
      ctx.translate(0, -24);
      ctx.rotate(spin);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-6, -1.5, 12, 3);
      ctx.restore();

      ctx.restore();
    };

    let rafId;
    const tick = (time) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const ctx = canvas.getContext('2d');

      // 1. Update running pigs
      for (const it of st.items) {
        if (it.type === 'pig' && (!st.caught || st.caught.id !== it.id)) {
          it.x += it.vx;
          if (it.x < 46) {
            it.x = 46;
            it.vx = Math.abs(it.vx);
          } else if (it.x > W - 46) {
            it.x = W - 46;
            it.vx = -Math.abs(it.vx);
          }
        }
      }

      // 2. Update claw physics
      if (!st.finished) {
        if (st.phase === 'swing') {
          st.angle += st.angleDir * 0.024;
          if (st.angle > 1.24) {
            st.angle = 1.24;
            st.angleDir = -1;
          } else if (st.angle < -1.24) {
            st.angle = -1.24;
            st.angleDir = 1;
          }
        } else if (st.phase === 'extend') {
          st.ropeLen += 7.2;
          const tipX = ORIGIN_X + Math.sin(st.angle) * st.ropeLen;
          const tipY = ORIGIN_Y + Math.cos(st.angle) * st.ropeLen;

          // Out of bounds
          if (tipX < 12 || tipX > W - 12 || tipY > H - 10) {
            st.phase = 'retract';
          } else {
            // Check collision with underground items
            for (let i = 0; i < st.items.length; i++) {
              const it = st.items[i];
              if (Math.hypot(tipX - it.x, tipY - it.y) <= it.r + 10) {
                if (it.type === 'tnt') {
                  // TNT Barrel explodes nearby items!
                  sound.explosion();
                  st.explosions.push({ x: it.x, y: it.y, r: 12, maxR: 118, life: 1 });
                  st.popups.push({ x: it.x, y: it.y - 10, text: '💥 BÙM!', color: '#ff6b1a', life: 1 });
                  st.items = st.items.filter((other) => Math.hypot(other.x - it.x, other.y - it.y) > 105);
                  st.phase = 'retract';
                } else {
                  st.caught = it;
                  st.items.splice(i, 1);
                  st.phase = 'retract';
                  sound.grabGold(it.value >= 500 || it.type === 'diamond');
                  syncHud();
                }
                break;
              }
            }
          }
        } else if (st.phase === 'retract') {
          const strong = Date.now() < st.strengthUntil;
          const speed = st.caught
            ? Math.max(1.5, (strong ? 9.5 : 5.6) / st.caught.weight)
            : 9.2;
          st.ropeLen -= speed;

          if (st.ropeLen <= 36) {
            st.ropeLen = 36;
            st.phase = 'swing';

            if (st.caught) {
              const item = st.caught;
              st.caught = null;

              if (item.type === 'bag') {
                const roll = Math.random();
                if (roll < 0.35) {
                  st.strengthUntil = Date.now() + 14000;
                  addScore(180, ORIGIN_X, ORIGIN_Y - 14, '⚡ +180$ SIÊU KÉO!', '#38bdf8');
                } else if (roll < 0.65 && enableTnt) {
                  st.dynamite += 1;
                  addScore(150, ORIGIN_X, ORIGIN_Y - 14, '🧨 +1 THUỐC NỔ & +150$', '#ff8a3d');
                } else {
                  const bonus = 250 + Math.floor(Math.random() * 4) * 100;
                  addScore(bonus, ORIGIN_X, ORIGIN_Y - 14, `🎁 +${bonus}$!`, '#fde047');
                }
              } else {
                const col = item.type === 'diamond' ? '#38e8ff' : item.type === 'pig' ? '#f9a8d4' : '#fde047';
                addScore(item.value, ORIGIN_X, ORIGIN_Y - 14, `+${item.value}$`, col);
              }
            }

            // Refill mine if player cleared almost all valuable items before targetScore
            const remainingVal = st.items.reduce((sum, x) => sum + (x.value || 150), 0);
            if (!st.finished && remainingVal < 400) {
              st.items = spawnMineItems({ enableDiamonds, enablePigs, enableTnt });
              st.popups.push({ x: W / 2, y: H / 2, text: '✨ MỎ VÀNG MỚI!', color: '#fbbf24', life: 1 });
            }
            syncHud();
          }
        }
      }

      // 3. Draw Background: Warm Orange-Sky Desert + Layered Mine Underground
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, '#0ea5e9');
      skyGrad.addColorStop(0.55, '#fb923c');
      skyGrad.addColorStop(1, '#fed7aa');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // Stylized desert mesas
      ctx.fillStyle = '#c2410c';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(48, 56);
      ctx.lineTo(132, 62);
      ctx.lineTo(178, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(W - 190, GROUND_Y);
      ctx.lineTo(W - 135, 52);
      ctx.lineTo(W - 45, 58);
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Golden surface strip
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, GROUND_Y - 8, W, 14);

      // Deep layered underground soil
      const soilGrad = ctx.createLinearGradient(0, GROUND_Y, 0, H);
      soilGrad.addColorStop(0, '#7c3214');
      soilGrad.addColorStop(0.45, '#5b220c');
      soilGrad.addColorStop(1, '#3b1507');
      ctx.fillStyle = soilGrad;
      ctx.fillRect(0, GROUND_Y + 6, W, H - GROUND_Y);

      // Subtle soil wave layers
      ctx.strokeStyle = 'rgba(255, 168, 92, 0.14)';
      ctx.lineWidth = 2;
      [GROUND_Y + 115, GROUND_Y + 230].forEach((ly) => {
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.bezierCurveTo(W * 0.3, ly - 16, W * 0.7, ly + 18, W, ly - 4);
        ctx.stroke();
      });

      // Side wooden mine support beams
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, GROUND_Y + 6, 12, H - GROUND_Y);
      ctx.fillRect(W - 12, GROUND_Y + 6, 12, H - GROUND_Y);

      // Draw Miner in Orange Happy Vivu Uniform
      drawHappyVivuMiner(ctx, time);

      // Draw Underground Items
      for (const it of st.items) {
        if (it.type === 'gold') drawGoldNugget(ctx, it);
        else if (it.type === 'rock') drawRock(ctx, it);
        else if (it.type === 'diamond') drawDiamond(ctx, it, time);
        else if (it.type === 'bag') drawBag(ctx, it);
        else if (it.type === 'tnt') drawTnt(ctx, it);
        else if (it.type === 'pig') drawPig(ctx, it, time);
      }

      // Draw Rope & Swinging Claw
      const tipX = ORIGIN_X + Math.sin(st.angle) * st.ropeLen;
      const tipY = ORIGIN_Y + Math.cos(st.angle) * st.ropeLen;

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ORIGIN_X, ORIGIN_Y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Draw caught item right at claw tip
      if (st.caught) {
        const c = { ...st.caught, x: tipX + Math.sin(st.angle) * (st.caught.r * 0.65), y: tipY + Math.cos(st.angle) * (st.caught.r * 0.65) };
        if (c.type === 'gold') drawGoldNugget(ctx, c);
        else if (c.type === 'rock') drawRock(ctx, c);
        else if (c.type === 'diamond') drawDiamond(ctx, c, time);
        else if (c.type === 'bag') drawBag(ctx, c);
        else if (c.type === 'pig') drawPig(ctx, c, time);
      }

      // Claw prongs
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(-st.angle);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      const spread = st.caught ? 0.35 : 0.62;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-12 * spread * 1.4, 12);
      ctx.lineTo(-5, 19);
      ctx.moveTo(0, 0);
      ctx.lineTo(12 * spread * 1.4, 12);
      ctx.lineTo(5, 19);
      ctx.stroke();
      ctx.fillStyle = '#ff6b1a';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Explosions
      for (let i = st.explosions.length - 1; i >= 0; i--) {
        const ex = st.explosions[i];
        ex.r += (ex.maxR - ex.r) * 0.22;
        ex.life -= 0.045;
        if (ex.life <= 0) {
          st.explosions.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = ex.life;
        const g = ctx.createRadialGradient(ex.x, ex.y, 4, ex.x, ex.y, ex.r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, '#fde047');
        g.addColorStop(0.75, '#ff6b1a');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating score popups
      for (let i = st.popups.length - 1; i >= 0; i--) {
        const p = st.popups[i];
        p.y -= 1.1;
        p.life -= 0.022;
        if (p.life <= 0) {
          st.popups.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.font = '900 18px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 4;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enableDiamonds, enablePigs, enableTnt, targetScore, dropClaw, throwDynamite, addScore, onProgress, syncHud]);

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      {/* Top Gold Miner HUD */}
      <div
        style={{
          width: '100%',
          maxWidth: W,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          padding: '8px 14px',
          borderRadius: 12,
          background: 'rgba(8, 20, 44, 0.92)',
          border: '1.5px solid rgba(255, 118, 36, 0.45)',
        }}
      >
        <div className="mono" style={{ fontWeight: 900, fontSize: '0.92rem', color: '#fde047' }}>
          💰 ${hud.score} <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>/ ${targetScore}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {hud.strengthSec > 0 && (
            <span className="badge badge-cyan mono">
              <Sparkles size={12} /> Siêu kéo: {hud.strengthSec}s
            </span>
          )}
          {enableDiamonds && <span className="badge badge-cyan">💎 Kim cương</span>}
          {enablePigs && <span className="badge badge-orange">🐷 Lợn chạy</span>}
          {enableTnt && (
            <span className="badge badge-rose mono">
              🧨 Thuốc nổ: ×{hud.dynamite}
            </span>
          )}
        </div>
      </div>

      {/* Interactive 60fps Gold Miner Canvas */}
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          dropClaw();
        }}
        style={{
          width: '100%',
          maxWidth: W,
          borderRadius: 16,
          overflow: 'hidden',
          border: '2px solid rgba(255, 118, 36, 0.65)',
          boxShadow: '0 0 34px rgba(255, 107, 26, 0.25)',
          cursor: 'pointer',
          userSelect: 'none',
          touchAction: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', width: '100%', maxWidth: W }}>
        <button
          type="button"
          className="btn btn-orange"
          style={{ flex: '1 1 160px', minHeight: 46, touchAction: 'manipulation' }}
          onPointerDown={(e) => {
            e.preventDefault();
            dropClaw();
          }}
        >
          <ArrowDown size={18} /> Thả móc câu
        </button>
        {enableTnt && (
          <button
            type="button"
            className="btn btn-rose"
            style={{ flex: '1 1 160px', minHeight: 46, touchAction: 'manipulation' }}
            disabled={hud.dynamite <= 0 || !hud.reelingHeavy}
            onPointerDown={(e) => {
              e.preventDefault();
              throwDynamite();
            }}
            title="Dùng khi đang kéo phải đá nặng để phá nổ ngay!"
          >
            <Flame size={17} /> Thuốc nổ ×{hud.dynamite}
          </button>
        )}
      </div>
    </div>
  );
}
