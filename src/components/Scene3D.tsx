import React, { useEffect, useRef, useState } from 'react';
import { LipSyncController, MOUTH_REST } from '../core/miraBrain';
import {
  addV,
  createSphereMesh,
  createTorusMesh,
  hexToRgb,
  lerpRgb,
  Obj3D,
  renderScene3D,
  rotateXYZ,
} from '../core/threeD';

const LOGO_RING = createTorusMesh(1.0, 0.035, 40, 5);
const LOGO_SEED = createSphereMesh(10, 14);
const ORB_HEAD = createSphereMesh(14, 20);
const ORB_EYE = createSphereMesh(6, 10);
const PREG_RING = createTorusMesh(1.0, 0.025, 48, 5);

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export const FemiLogo: React.FC<{ size?: number; animate?: boolean; dark?: boolean }> = ({
  size = 96,
  animate = true,
  dark = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();
  const shouldAnimate = animate && !reduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const startColor = hexToRgb(dark ? '#E6B8DF' : '#4A1942');
    const endColor = hexToRgb('#2A7F83');
    const seedColor = hexToRgb('#D9776B');

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = shouldAnimate ? ((now - start) % 14000) / 14000 : 0.12;
      const rings = 5;
      const objs: Obj3D[] = [
        { mesh: LOGO_SEED, color: seedColor, emissive: 0.6, scale: { x: 0.2, y: 0.2, z: 0.2 } },
      ];
      for (let i = 0; i < rings; i++) {
        objs.push({
          mesh: LOGO_RING,
          color: lerpRgb(startColor, endColor, i / (rings - 1)),
          rotation: {
            x: Math.PI / 2 + (i - 2) * 0.32 + Math.sin(t * 2 * Math.PI + i) * 0.12,
            y: (i * Math.PI) / rings,
            z: 0,
          },
          alpha: 0.9,
          doubleSided: true,
        });
      }
      renderScene3D(ctx, size, size, objs, 2 * Math.PI * t, 0.5, 4.2, 1.15);
      if (shouldAnimate) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size, shouldAnimate, dark]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      aria-label="FEMITIENO logo"
      role="img"
    />
  );
};

export const MiraAvatar: React.FC<{
  speaking: boolean;
  lip?: LipSyncController | null;
  size?: number;
}> = ({ speaking, lip, size = 96 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const coral = hexToRgb('#D9776B');
    const navy = hexToRgb('#14213D');
    const cheek = hexToRgb('#F2C9C2');

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = speaking && !reduced ? ((now - start) % 2400) / 2400 : 0;
      const bob = speaking && !reduced ? Math.sin(t * Math.PI * 2) * 0.05 : 0;
      const tiltY = speaking && !reduced ? Math.sin(t * Math.PI * 4) * 0.08 : 0;

      const objs: Obj3D[] = [
        { mesh: ORB_HEAD, color: coral, position: { x: 0, y: bob, z: 0 }, rotation: { x: 0, y: tiltY, z: 0 } },
        {
          mesh: ORB_EYE,
          color: navy,
          position: addV(rotateXYZ({ x: -0.34, y: 0.16, z: -0.9 }, 0, tiltY, 0), { x: 0, y: bob, z: 0 }),
          scale: { x: 0.085, y: 0.1, z: 0.05 },
        },
        {
          mesh: ORB_EYE,
          color: navy,
          position: addV(rotateXYZ({ x: 0.34, y: 0.16, z: -0.9 }, 0, tiltY, 0), { x: 0, y: bob, z: 0 }),
          scale: { x: 0.085, y: 0.1, z: 0.05 },
        },
        {
          mesh: ORB_EYE,
          color: cheek,
          position: addV(rotateXYZ({ x: -0.58, y: -0.12, z: -0.74 }, 0, tiltY, 0), { x: 0, y: bob, z: 0 }),
          scale: { x: 0.13, y: 0.08, z: 0.04 },
          emissive: 0.5,
          alpha: 0.8,
        },
        {
          mesh: ORB_EYE,
          color: cheek,
          position: addV(rotateXYZ({ x: 0.58, y: -0.12, z: -0.74 }, 0, tiltY, 0), { x: 0, y: bob, z: 0 }),
          scale: { x: 0.13, y: 0.08, z: 0.04 },
          emissive: 0.5,
          alpha: 0.8,
        },
      ];

      const { project } = renderScene3D(ctx, size, size, objs, 0, 0, 4.0, 1.08);
      const m = speaking ? (lip?.sample() ?? MOUTH_REST) : MOUTH_REST;
      const anchor = addV(rotateXYZ({ x: 0, y: -0.38, z: -0.88 }, 0, tiltY, 0), { x: 0, y: bob, z: 0 });
      const pr = project(anchor);
      const unit = pr.scale;
      const w = unit * (0.1 + 0.26 * m.width);
      const h = unit * (0.018 + 0.2 * m.open);

      if (m.open < 0.06) {
        ctx.beginPath();
        ctx.moveTo(pr.x - unit * 0.17, pr.y);
        ctx.quadraticCurveTo(pr.x, pr.y + unit * 0.09, pr.x + unit * 0.17, pr.y);
        ctx.strokeStyle = '#14213D';
        ctx.lineWidth = Math.max(2, unit * 0.04);
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, w, h, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#14213D';
        ctx.fill();
        if (m.teeth) {
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fillRect(pr.x - w * 0.76, pr.y - h * 0.9, w * 1.52, h * 0.72);
        }
      }

      if (speaking && !reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [speaking, lip, size, reduced]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      aria-label="MIRA companion orb"
      role="img"
    />
  );
};

export const PregnancyOrb: React.FC<{ weeks: number; dark?: boolean }> = ({ weeks, dark = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();
  const [rot, setRot] = useState({ yaw: 0, pitch: 0.6 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 240;
    const h = 180;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const primary = hexToRgb(dark ? '#E6B8DF' : '#4A1942');
    const secondary = hexToRgb(dark ? '#7FD1D4' : '#236C70');
    const tertiary = hexToRgb(dark ? '#D9776B' : '#A63F34');

    const f = Math.max(0, Math.min(40, weeks)) / 40;
    const r = 0.18 + 0.45 * f;
    const a = -Math.PI / 2 + 2 * Math.PI * f;

    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = reduced ? 0 : ((now - start) % 20000) / 20000;
      const objs: Obj3D[] = [
        { mesh: PREG_RING, color: secondary, scale: { x: 1.15, y: 1, z: 1.15 } },
        { mesh: ORB_HEAD, color: tertiary, scale: { x: r, y: r, z: r } },
        {
          mesh: ORB_HEAD,
          color: primary,
          emissive: 0.4,
          position: { x: Math.cos(a) * 1.15, y: 0, z: Math.sin(a) * 1.15 },
          scale: { x: 0.09, y: 0.09, z: 0.09 },
        },
      ];
      renderScene3D(ctx, w, h, objs, rot.yaw + 2 * Math.PI * t, rot.pitch, 4.4, 1.3);
      if (!reduced) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [weeks, dark, rot, reduced]);

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label="Abstract 3D progress visual: a sphere that grows with gestational age. Not anatomical and not to scale. Drag or use arrow keys to rotate."
        className="cursor-grab active:cursor-grabbing outline-none rounded-xl"
        style={{ width: 240, height: 180 }}
        onPointerDown={(e) => {
          dragRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          dragRef.current = { x: e.clientX, y: e.clientY };
          setRot((prev) => ({
            yaw: prev.yaw + dx * 0.011,
            pitch: Math.max(-1.4, Math.min(1.4, prev.pitch - dy * 0.011)),
          }));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
        onKeyDown={(e) => {
          const step = 0.14;
          if (e.key === 'ArrowLeft') setRot((p) => ({ ...p, yaw: p.yaw - step }));
          else if (e.key === 'ArrowRight') setRot((p) => ({ ...p, yaw: p.yaw + step }));
          else if (e.key === 'ArrowUp') setRot((p) => ({ ...p, pitch: Math.max(-1.4, p.pitch - step) }));
          else if (e.key === 'ArrowDown') setRot((p) => ({ ...p, pitch: Math.min(1.4, p.pitch + step) }));
        }}
      />
      <span className="text-xs opacity-65 mt-1">Abstract progress visual (not anatomical, not to scale). Drag to rotate.</span>
    </div>
  );
};
