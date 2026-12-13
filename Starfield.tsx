import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  /** 0 = far, 1 = near. Drives size, drift speed and parallax. */
  z: number;
  size: number;
  alpha: number;
  phase: number;
  twinkle: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

// Mostly white with a few brand-coloured stars.
const COLORS = ["#ffffff", "#ffffff", "#ffffff", "#b78aff", "#00f0ff", "#ff477e"];
const TAU = Math.PI * 2;

interface Props {
  warping: boolean;
  paused: boolean;
  reducedMotion: boolean;
}

export function Starfield({ warping, paused, reducedMotion }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ warping, paused });

  useEffect(() => {
    live.current = { warping, paused };
  }, [warping, paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let warp = 0;
    let shooting: ShootingStar | null = null;
    let nextShooting = last + 3000 + Math.random() * 6000;
    const stars: Star[] = [];
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const makeStar = (): Star => {
      const z = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        z,
        size: 0.35 + z * 1.1 + Math.random() * 0.4,
        alpha: 0.35 + Math.random() * 0.65,
        phase: Math.random() * TAU,
        twinkle: 0.5 + Math.random() * 1.6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      };
    };

    const render = (now: number, dt: number) => {
      const target = live.current.warping && !reducedMotion ? 1 : 0;
      warp += (target - warp) * Math.min(1, dt * (target ? 2.4 : 3.5));
      if (warp < 0.002) warp = 0;
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 4);
      mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 4);

      const cx = w / 2;
      const cy = h / 2;
      const drift = 14 * (1 - warp);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";

      for (const s of stars) {
        const depth = 0.25 + s.z * 0.75;
        const px = mouse.x * depth * drift;
        const py = mouse.y * depth * drift;

        if (warp > 0) {
          // Warp: stars streak outward from the centre, faster the further out they are.
          const dx = s.x - cx;
          const dy = s.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist;
          const uy = dy / dist;
          const speed = (60 + dist * 3.2) * warp * depth;
          s.x += ux * speed * dt;
          s.y += uy * speed * dt;
          if (s.x < -20 || s.x > w + 20 || s.y < -20 || s.y > h + 20) {
            s.x = Math.random() * w;
            s.y = Math.random() * h;
            continue;
          }
          const streak = Math.min(160, speed * 0.07);
          ctx.globalAlpha = Math.min(1, s.alpha + warp * 0.4);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.size * (1.2 + warp * 0.8);
          ctx.beginPath();
          ctx.moveTo(s.x + px, s.y + py);
          ctx.lineTo(s.x + px - ux * streak, s.y + py - uy * streak);
          ctx.stroke();
        } else {
          s.y += (5 + depth * 22) * dt;
          if (s.y > h + 4) {
            s.y = -4;
            s.x = Math.random() * w;
          }
          ctx.globalAlpha = s.alpha * (0.65 + 0.35 * Math.sin(now * 0.001 * s.twinkle + s.phase));
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x + px, s.y + py, s.size, 0, TAU);
          ctx.fill();
        }
      }

      // The occasional shooting star, only while cruising.
      if (!warp && !reducedMotion) {
        if (!shooting && now > nextShooting) {
          const dir = Math.random() < 0.5 ? 1 : -1;
          shooting = {
            x: w * (0.15 + Math.random() * 0.7),
            y: h * Math.random() * 0.35,
            vx: dir * (520 + Math.random() * 300),
            vy: 220 + Math.random() * 160,
            life: 0,
            max: 0.7 + Math.random() * 0.4,
          };
        }
        if (shooting) {
          shooting.life += dt;
          shooting.x += shooting.vx * dt;
          shooting.y += shooting.vy * dt;
          const k = shooting.life / shooting.max;
          if (k >= 1) {
            shooting = null;
            nextShooting = now + 5000 + Math.random() * 9000;
          } else {
            const tx = shooting.x - shooting.vx * 0.16;
            const ty = shooting.y - shooting.vy * 0.16;
            const grad = ctx.createLinearGradient(shooting.x, shooting.y, tx, ty);
            grad.addColorStop(0, `rgba(255,255,255,${0.9 * Math.sin(k * Math.PI)})`);
            grad.addColorStop(1, "rgba(155,92,246,0)");
            ctx.globalAlpha = 1;
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(shooting.x, shooting.y);
            ctx.lineTo(tx, ty);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Rescale instead of reseeding: mobile browsers fire resize every time
      // the address bar slides, and reseeding made the whole sky jump.
      if (w && h) {
        for (const s of stars) {
          s.x *= nw / w;
          s.y *= nh / h;
        }
      }
      w = nw;
      h = nh;
      const target = Math.min(700, Math.floor((w * h) / 4000));
      while (stars.length < target) stars.push(makeStar());
      if (stars.length > target) stars.length = target;
      if (reducedMotion) render(performance.now(), 0);
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !w || !h) return;
      mouse.tx = e.clientX / w - 0.5;
      mouse.ty = e.clientY / h - 0.5;
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (live.current.paused) return;
      render(now, dt);
    };

    resize();
    window.addEventListener("resize", resize);
    if (!reducedMotion) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [reducedMotion]);

  return (
    <>
      <div className="nebula" data-warp={warping} aria-hidden="true" />
      <canvas ref={canvasRef} className="starfield" aria-hidden="true" />
    </>
  );
}
