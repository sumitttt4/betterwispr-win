"use client";

import { useEffect, useRef } from "react";

/**
 * Procedural halftone artwork (no image assets): a cobalt-to-peach dusk sky printed through a
 * dot screen, with a hilltop and an open-armed statue silhouette on the right.
 * Drawn on a <canvas>: first a smooth "source" image, then a halftone dot layer whose dots
 * sample the source color (lighter dots over blue, bluish dots over peach).
 */

const SKY_STOPS: Array<[number, string]> = [
  [0, "#0A22D4"],
  [0.34, "#1D3BE0"],
  [0.52, "#4F5FDC"],
  [0.64, "#9483CF"],
  [0.76, "#DDAEB6"],
  [0.88, "#F8C6AF"],
  [1, "#FCD0B6"],
];
const INK = "#1630D3"; // silhouette cobalt
const INK_LIGHT = "#5A6BEA"; // highlights on rocks / statue

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawSource(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  SKY_STOPS.forEach(([o, c]) => sky.addColorStop(o, c));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Scene scale: anchored to the bottom-right corner, never too big on narrow screens
  const s = Math.min(h / 820, w / 900);
  const rand = mulberry32(11);
  const hillW = 560 * s;
  const hillH = 150 * s;
  const left = w - hillW;
  const peakT = 0.62; // where along the hill the summit sits
  const summitX = left + hillW * peakT;

  // Hill profile: gentle rise from the left, summit, then a short drop to the right edge
  const profile = (x: number) => {
    const t = (x - left) / hillW;
    if (t <= 0) return h;
    if (t < peakT) {
      const u = t / peakT;
      return h - hillH * Math.pow(Math.sin((u * Math.PI) / 2), 1.6);
    }
    const u = (t - peakT) / (1 - peakT);
    return h - hillH * (1 - 0.35 * u * u);
  };

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(left, h);
  for (let x = left; x <= w + 2; x += 2) ctx.lineTo(x, profile(x));
  ctx.lineTo(w + 2, h);
  ctx.closePath();
  ctx.fill();

  // Tree canopy: clusters of small crowns hugging the profile
  for (let i = 0; i < 160; i++) {
    const x = left + 10 * s + rand() * (hillW - 10 * s);
    const t = (x - left) / hillW;
    const r = (2.5 + rand() * (t < 0.15 ? 4 : 10)) * s;
    const y = profile(x) + rand() * 16 * s;
    ctx.beginPath();
    ctx.arc(x, y - r * 0.4, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Exposed granite faces: soft lighter streaks down the right slope
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = INK_LIGHT;
  for (let i = 0; i < 6; i++) {
    const x = summitX - 40 * s + i * 34 * s + rand() * 10 * s;
    const top = profile(x) + (28 + rand() * 20) * s;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.quadraticCurveTo(x + 10 * s, top + 40 * s, x + 4 * s, h);
    ctx.lineTo(x - 6 * s, h);
    ctx.quadraticCurveTo(x - 4 * s, top + 40 * s, x, top);
    ctx.fill();
  }
  ctx.restore();

  // Terrace with railing on the summit
  const baseX = summitX;
  const platY = profile(baseX) - 10 * s;
  ctx.fillStyle = INK;
  ctx.fillRect(baseX - 70 * s, platY, 140 * s, 16 * s);
  ctx.fillStyle = INK_LIGHT;
  ctx.fillRect(baseX - 70 * s, platY - 1.5 * s, 140 * s, 2 * s);
  for (let i = 0; i <= 28; i++) ctx.fillRect(baseX - 70 * s + i * 5 * s, platY - 6 * s, 1 * s, 6 * s);

  // Pedestal
  ctx.fillStyle = INK;
  ctx.fillRect(baseX - 13 * s, platY - 36 * s, 26 * s, 36 * s);
  ctx.fillRect(baseX - 16 * s, platY - 40 * s, 32 * s, 5 * s);

  // Statue: flared robe, tapered outstretched arms, head
  const feetY = platY - 40 * s;
  const shoulderY = feetY - 92 * s;
  ctx.fillStyle = "#CDD2F6";
  ctx.beginPath();
  ctx.moveTo(baseX - 12 * s, feetY);
  ctx.quadraticCurveTo(baseX - 9 * s, feetY - 45 * s, baseX - 8 * s, shoulderY + 4 * s);
  ctx.lineTo(baseX + 8 * s, shoulderY + 4 * s);
  ctx.quadraticCurveTo(baseX + 9 * s, feetY - 45 * s, baseX + 12 * s, feetY);
  ctx.closePath();
  ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(baseX + dir * 6 * s, shoulderY);
    ctx.quadraticCurveTo(baseX + dir * 34 * s, shoulderY - 2 * s, baseX + dir * 60 * s, shoulderY + 3 * s);
    ctx.lineTo(baseX + dir * 61 * s, shoulderY + 6.5 * s);
    ctx.quadraticCurveTo(baseX + dir * 30 * s, shoulderY + 6 * s, baseX + dir * 7 * s, shoulderY + 16 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(baseX, shoulderY - 7 * s, 5 * s, 6.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // shadow side of the robe
  ctx.fillStyle = "#8390E4";
  ctx.beginPath();
  ctx.moveTo(baseX + 2 * s, shoulderY + 8 * s);
  ctx.lineTo(baseX + 8 * s, shoulderY + 8 * s);
  ctx.quadraticCurveTo(baseX + 9 * s, feetY - 45 * s, baseX + 12 * s, feetY);
  ctx.lineTo(baseX + 3 * s, feetY);
  ctx.closePath();
  ctx.fill();
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function render(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1) Source image (also the base layer under the dots)
  drawSource(ctx, w, h);
  const src = ctx.getImageData(0, 0, w * dpr, h * dpr).data;

  // 2) Halftone dot screen sampled from the source
  const cell = 5;
  const [br, bg, bb] = hexToRgb(INK);
  for (let y = cell / 2; y < h; y += cell) {
    for (let x = cell / 2; x < w; x += cell) {
      const i = (Math.floor(y * dpr) * w * dpr + Math.floor(x * dpr)) * 4;
      const r = src[i];
      const g = src[i + 1];
      const b = src[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const blueness = Math.max(0, (b - r) / 255);
      // Pale dots over blue (A) blend smoothly into cobalt dots over peach (B): no seam.
      const kA = 0.26 + (1 - blueness) * 0.3;
      const kB = 0.2 + (1 - lum) * 0.3;
      const wA = Math.min(1, Math.max(0, (blueness - 0.02) / 0.35));
      const ar = r + (255 - r) * kA;
      const ag = g + (240 - g) * kA;
      const ab = b + (236 - b) * kA;
      const cr = r + (br - r) * kB;
      const cg = g + (bg - g) * kB;
      const cb = b + (bb - b) * kB;
      const dr = cr + (ar - cr) * wA;
      const dg = cg + (ag - cg) * wA;
      const db = cb + (ab - cb) * wA;
      const radius = (0.75 + (1 - lum) * 0.7) * (1 - wA) + (0.55 + (1 - blueness) * 0.7) * wA;
      ctx.fillStyle = `rgb(${dr | 0},${dg | 0},${db | 0})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function HalftoneFooterArt({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let frame = 0;
    const draw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => render(canvas));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
