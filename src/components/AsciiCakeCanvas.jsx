import React, { useEffect, useRef } from 'react';

const CONFETTI_COLORS = ['#ff8fab', '#72efdd', '#ffd166', '#b8b8ff', '#80ed99', '#f4a261'];

export function getSlotNormalizedPositions(slotCount) {
  const count = Math.max(1, Math.min(8, slotCount));
  const positions = [];
  const span = Math.min(0.16, 0.025 * count + 0.02);
  const startX = 0.5 - span / 2;
  for (let i = 0; i < count; i++) {
    const x = count === 1 ? 0.5 : startX + (span * i) / (count - 1);
    positions.push({ slot: i + 1, x, y: 0.58 });
  }
  return positions;
}

export default function AsciiCakeCanvas({
  slotCount,
  wishes,
  placedSlots,
  litSlots,
  activeSlot,
  celebrating,
  onSlotClick
}) {
  const canvasRef = useRef(null);
  const smokeRef = useRef([]);
  const confettiRef = useRef([]);
  const prevLitRef = useRef(new Set(litSlots));
  const firefliesRef = useRef(
    Array.from({ length: 18 }, (_, i) => ({
      x: 0.15 + ((i * 37) % 70) / 100,
      y: 0.25 + ((i * 53) % 55) / 100,
      phase: i * 0.9,
      speed: 0.0015 + (i % 4) * 0.0005,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]
    }))
  );

  // Spawn pixel smoke when a lit candle is extinguished
  useEffect(() => {
    const prev = prevLitRef.current;
    const positions = getSlotNormalizedPositions(slotCount);
    for (const s of prev) {
      if (!litSlots.has(s) && placedSlots.has(s)) {
        const pos = positions.find((p) => p.slot === s);
        if (pos) {
          for (let i = 0; i < 8; i++) {
            smokeRef.current.push({
              x: pos.x + (Math.random() - 0.5) * 0.02,
              y: pos.y - 0.07,
              vx: (Math.random() - 0.5) * 0.0008,
              vy: -0.0012 - Math.random() * 0.0014,
              life: 1.0,
              size: i % 2 === 0 ? 1 : 2
            });
          }
        }
      }
    }
    prevLitRef.current = new Set(litSlots);
  }, [litSlots, placedSlots, slotCount]);

  // Spawn pixel confetti when celebrating
  useEffect(() => {
    if (!celebrating) return;
    const burst = [];
    for (let i = 0; i < 80; i++) {
      burst.push({
        x: 0.2 + Math.random() * 0.6,
        y: 0.15 + Math.random() * 0.25,
        vx: (Math.random() - 0.5) * 0.006,
        vy: -0.004 - Math.random() * 0.004,
        gravity: 0.00018,
        life: 1.0,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]
      });
    }
    confettiRef.current = burst;
  }, [celebrating]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    }

    resize();
    window.addEventListener('resize', resize);

    function pxRect(x, y, pw, ph, color, glow = null) {
      ctx.save();
      ctx.fillStyle = color;
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 8;
      }
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(pw), Math.round(ph));
      ctx.restore();
    }

    function draw(time) {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const p = Math.max(3, Math.min(5, Math.floor(w / 135)));
      const centerX = w * 0.5;
      const topY = h * 0.62;

      // Pixel-Art Cake Tiers (centered)
      // Top Tier (width: 34p, height: 8p)
      const t1W = 34 * p;
      const t1X = centerX - t1W / 2;
      pxRect(t1X, topY, t1W, 8 * p, '#f4d58d');
      pxRect(t1X, topY + 7 * p, t1W, p, '#e6b873');
      // Top tier dripping cream frosting
      pxRect(t1X - p, topY - p, t1W + 2 * p, 3 * p, '#fff5e4');
      for (let i = 0; i < 34; i += 4) {
        pxRect(t1X + i * p, topY + 2 * p, 2 * p, (i % 8 === 0 ? 2 : 1) * p, '#fff5e4');
      }

      // Middle Tier (width: 44p, height: 9p)
      const t2Y = topY + 8 * p;
      const t2W = 44 * p;
      const t2X = centerX - t2W / 2;
      pxRect(t2X, t2Y, t2W, 9 * p, '#e6b873');
      pxRect(t2X, t2Y + 8 * p, t2W, p, '#d49a52');
      // Middle tier strawberry frosting
      pxRect(t2X - p, t2Y, t2W + 2 * p, 3 * p, '#ffafcc');
      for (let i = 1; i < 44; i += 4) {
        pxRect(t2X + i * p, t2Y + 3 * p, 2 * p, (i % 8 === 1 ? 2 : 1) * p, '#ffafcc');
      }

      // Bottom Tier (width: 54p, height: 10p)
      const t3Y = t2Y + 9 * p;
      const t3W = 54 * p;
      const t3X = centerX - t3W / 2;
      pxRect(t3X, t3Y, t3W, 10 * p, '#f4d58d');
      pxRect(t3X, t3Y + 9 * p, t3W, p, '#c48f4a');
      // Bottom tier mint/sky frosting
      pxRect(t3X - p, t3Y, t3W + 2 * p, 3 * p, '#90e0ef');
      for (let i = 0; i < 54; i += 5) {
        pxRect(t3X + i * p, t3Y + 3 * p, 2 * p, 2 * p, '#90e0ef');
      }

      // Pixel Sprinkles & Cherries
      const sprinkles = [
        [t1X + 5 * p, topY + 4 * p, '#ff595e'],
        [t1X + 14 * p, topY + 5 * p, '#72efdd'],
        [t1X + 24 * p, topY + 4 * p, '#b8b8ff'],
        [t2X + 7 * p, t2Y + 6 * p, '#ffd166'],
        [t2X + 21 * p, t2Y + 5 * p, '#72efdd'],
        [t2X + 34 * p, t2Y + 6 * p, '#ff595e'],
        [t3X + 9 * p, t3Y + 6 * p, '#ff8fab'],
        [t3X + 26 * p, t3Y + 7 * p, '#ffd166'],
        [t3X + 43 * p, t3Y + 6 * p, '#80ed99']
      ];
      for (const [sx, sy, sc] of sprinkles) {
        pxRect(sx, sy, p, p, sc);
      }

      // Pixel Cake Stand / Plate
      const plateY = t3Y + 10 * p;
      pxRect(centerX - 31 * p, plateY, 62 * p, 2 * p, '#e6dccf');
      pxRect(centerX - 28 * p, plateY + 2 * p, 56 * p, p, '#b8afa3');
      pxRect(centerX - 6 * p, plateY + 3 * p, 12 * p, 3 * p, '#d6c7b2');
      pxRect(centerX - 12 * p, plateY + 6 * p, 24 * p, 2 * p, '#e6dccf');

      // Cute Pixel Cherries on Cake Edges
      pxRect(t1X + p, topY - 3 * p, 2 * p, 2 * p, '#ff595e', '#ff595e');
      pxRect(t1X + 2 * p, topY - 4 * p, p, p, '#80ed99');
      pxRect(t1X + t1W - 3 * p, topY - 3 * p, 2 * p, 2 * p, '#ff595e', '#ff595e');
      pxRect(t1X + t1W - 2 * p, topY - 4 * p, p, p, '#80ed99');

      // Floating Whimsical Pixel Stars / Fireflies
      for (const f of firefliesRef.current) {
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * f.speed + f.phase));
        const fx = (f.x + Math.sin(time * 0.0006 + f.phase) * 0.015) * w;
        const fy = (f.y + Math.cos(time * 0.0008 + f.phase) * 0.015) * h;
        ctx.save();
        ctx.globalAlpha = pulse * 0.85;
        pxRect(fx, fy, p, p, f.color, f.color);
        if (pulse > 0.75) {
          pxRect(fx - p, fy, p, p, f.color);
          pxRect(fx + p, fy, p, p, f.color);
          pxRect(fx, fy - p, p, p, f.color);
          pxRect(fx, fy + p, p, p, f.color);
        }
        ctx.restore();
      }

      // Draw 1-8 Pixel Candles
      const positions = getSlotNormalizedPositions(slotCount);
      const tick = Math.floor(time / 130);

      for (const pos of positions) {
        const sx = pos.x * w;
        const sy = topY - p;
        const isPlaced = placedSlots.has(pos.slot);
        const isLit = litSlots.has(pos.slot);
        const isSelected = activeSlot === pos.slot;
        const wish = wishes.find((item) => item.slot === pos.slot);
        const candleColor = wish?.color || '#ffd166';

        if (!isPlaced) {
          pxRect(sx - p, sy - 2 * p, 2 * p, 2 * p, isSelected ? '#ffb347' : 'rgba(245, 239, 230, 0.3)');
          continue;
        }

        // Candle body
        pxRect(sx - p, sy - 7 * p, 2 * p, 7 * p, candleColor, isSelected ? candleColor : null);
        // Candle highlight stripe
        pxRect(sx - p, sy - 7 * p, Math.max(2, Math.floor(p * 0.5)), 7 * p, 'rgba(255,255,255,0.35)');
        // Wick
        pxRect(sx - Math.floor(p / 2), sy - 8 * p, p, p, '#3a322d');

        // Animated 3-frame Pixel Flame
        if (isLit) {
          const frame = (tick + pos.slot) % 3;
          const sway = frame === 1 ? -1 : frame === 2 ? 1 : 0;
          pxRect(sx - p + sway, sy - 11 * p, 2 * p, 3 * p, '#ff7b29', '#ff7b29');
          pxRect(sx - Math.floor(p * 0.5) + sway, sy - 12 * p, p, 3 * p, '#ffd166', '#ffd166');
          pxRect(sx - Math.floor(p * 0.5) + sway, sy - 10 * p, p, p, '#fff3b0');
        }
      }

      // Update & draw rising pixel smoke
      smokeRef.current = smokeRef.current.filter((s) => s.life > 0.02);
      for (const s of smokeRef.current) {
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.014;
        pxRect(
          s.x * w,
          s.y * h,
          s.size * p,
          s.size * p,
          `rgba(230, 220, 207, ${Math.max(0, s.life * 0.7)})`
        );
      }

      // Update & draw pixel confetti
      confettiRef.current = confettiRef.current.filter((c) => c.life > 0.02 && c.y < 1.05);
      for (const c of confettiRef.current) {
        c.x += c.vx;
        c.y += c.vy;
        c.vy += c.gravity;
        c.life -= 0.006;
        ctx.save();
        ctx.globalAlpha = Math.max(0, c.life);
        pxRect(c.x * w, c.y * h, p * 1.4, p * 1.4, c.color, c.color);
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [slotCount, wishes, placedSlots, litSlots, activeSlot]);

  function handleCanvasClick(e) {
    if (!onSlotClick || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const positions = getSlotNormalizedPositions(slotCount);
    let nearest = positions[0];
    let minDist = Infinity;
    for (const pos of positions) {
      const d = Math.abs(pos.x - nx);
      if (d < minDist) {
        minDist = d;
        nearest = pos;
      }
    }
    if (nearest && minDist < 0.08) {
      onSlotClick(nearest.slot);
    }
  }

  return (
    <canvas
      ref={canvasRef}
      className="ascii-cake-canvas"
      onClick={handleCanvasClick}
      aria-label="Pixel Art Birthday Cake Canvas"
    />
  );
}
