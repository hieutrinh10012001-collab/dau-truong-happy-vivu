import React, { useEffect, useRef } from 'react';
import { sound } from '../utils/sound';

const PALETTE = [
  '#ff6b1a', // Happy Vivu Orange
  '#fbbf24', // Champion Gold
  '#fde047', // Bright Yellow
  '#38bdf8', // Cyber Cyan
  '#34d399', // Emerald
  '#f472b6', // Neon Pink
  '#ffffff', // Spark White
];

export default function FireworksOverlay({ mode = 'round' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const particles = [];
    const rockets = [];

    const explode = (x, y, baseColor) => {
      const count = mode === 'finale' ? 56 : 42;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = 1.8 + Math.random() * (mode === 'finale' ? 5.6 : 4.6);
        const color =
          Math.random() < 0.65
            ? baseColor
            : PALETTE[Math.floor(Math.random() * PALETTE.length)];
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.014,
          radius: 1.8 + Math.random() * 2.4,
          color,
          trail: [],
        });
      }
      sound.fireworkPop?.();
    };

    const launchRocket = (tx = null) => {
      const x = tx ?? width * (0.14 + Math.random() * 0.72);
      const targetY = height * (0.14 + Math.random() * 0.34);
      const color = PALETTE[Math.floor(Math.random() * (PALETTE.length - 1))];
      rockets.push({
        x,
        y: height + 10,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -(8.5 + Math.random() * 3.5),
        targetY,
        color,
      });
    };

    // Initial celebratory volley
    const initialTimes =
      mode === 'finale'
        ? [80, 320, 620, 1050, 1550, 2150, 2850, 3600, 4450, 5400, 6500, 7700]
        : [60, 340, 720, 1200, 1750, 2400];

    const timers = initialTimes.map((ms, i) =>
      setTimeout(() => {
        const spreadX =
          i % 3 === 0
            ? width * (0.16 + Math.random() * 0.18)
            : i % 3 === 1
            ? width * (0.66 + Math.random() * 0.18)
            : width * (0.38 + Math.random() * 0.24);
        launchRocket(spreadX);
      }, ms)
    );

    let rafId;
    const startTs = performance.now();
    const maxDurationMs = mode === 'finale' ? 11500 : 5600;

    const tick = (now) => {
      ctx.clearRect(0, 0, width, height);

      // Update rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.08;

        ctx.save();
        ctx.fillStyle = r.color;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -1.2) {
          explode(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // Update explosion particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 5) p.trail.shift();

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.982;
        p.vy = p.vy * 0.982 + 0.065;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        // Glow tail
        if (p.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = p.alpha * 0.45;
          ctx.lineWidth = p.radius * 0.85;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let t = 1; t < p.trail.length; t++) {
            ctx.lineTo(p.trail[t].x, p.trail[t].y);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Bright spark head
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (now - startTs < maxDurationMs || rockets.length > 0 || particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', onResize);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 60,
      }}
    />
  );
}
