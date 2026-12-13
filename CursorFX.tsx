import { useEffect, useRef } from "react";
import { audio } from "../lib/audio";
import { fx } from "../lib/fx";
import { DEFAULT_TRAIL, type Ship } from "../lib/ships";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  drag: number;
  color: string;
}

interface Ring {
  x: number;
  y: number;
  life: number;
  max: number;
}

const HOVERABLE = 'a,button,select,label,summary,[role="button"]';
const TEXT_FIELD = 'input[type="search"],input[type="text"],textarea';
const NO_BOOM = 'a,button,input,textarea,select,label,iframe,[role="dialog"],[data-no-boom]';
const TAU = Math.PI * 2;
/** Rendered ship is 38px; nose sits at (19, 2), engines ~27px behind it. */
const NOSE_X = 19;
const NOSE_Y = 2;
const SHIP_LENGTH = 27;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = (list: readonly string[]) => list[Math.floor(Math.random() * list.length)];

interface Props {
  ship: Ship | null;
  /** True when the ship should replace the system cursor right now. */
  cursorActive: boolean;
  reducedMotion: boolean;
}

/**
 * Ship cursor + exhaust trail + click explosions.
 *
 * The original created a DOM node for every flame and spark (dozens per
 * second). Everything is now drawn on one canvas, and the loop sleeps
 * whenever nothing is moving.
 */
export function CursorFX({ ship, cursorActive, reducedMotion }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rocketRef = useRef<HTMLDivElement>(null);
  const live = useRef({ ship, cursorActive, reducedMotion });

  useEffect(() => {
    live.current = { ship, cursorActive, reducedMotion };
  }, [ship, cursorActive, reducedMotion]);

  useEffect(() => {
    document.documentElement.classList.toggle("ship-cursor", cursorActive);
    if (!cursorActive && rocketRef.current) rocketRef.current.dataset.visible = "false";
    return () => document.documentElement.classList.remove("ship-cursor");
  }, [cursorActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const rocket = rocketRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !rocket || !ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let running = false;
    let last = 0;
    let dirty = false;
    const particles: Particle[] = [];
    const rings: Ring[] = [];
    const ptr = { x: -100, y: -100, lastX: 0, lastY: 0, angle: 0, target: 0, lastFlame: 0, seen: false };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const place = () => {
      const s = live.current.ship;
      if (!s) return;
      if (s.hotspot === "nose") {
        // Pivot on the nose so the tip always marks the exact click point.
        rocket.style.transformOrigin = `${NOSE_X}px ${NOSE_Y}px`;
        rocket.style.transform = `translate3d(${ptr.x - NOSE_X}px,${ptr.y - NOSE_Y}px,0) rotate(${ptr.angle}deg)`;
      } else {
        rocket.style.transformOrigin = "50% 50%";
        rocket.style.transform = `translate3d(${ptr.x - 19}px,${ptr.y - 19}px,0)`;
      }
    };

    const flame = () => {
      const s = live.current.ship;
      if (!s) return;
      const heading = (((s.hotspot === "nose" ? ptr.angle : ptr.target) - 90) * Math.PI) / 180;
      const back = s.hotspot === "nose" ? SHIP_LENGTH : 15;
      particles.push({
        x: ptr.x - Math.cos(heading) * back + rand(-3, 3),
        y: ptr.y - Math.sin(heading) * back + rand(-3, 3),
        vx: -Math.cos(heading) * 40 + rand(-15, 15),
        vy: -Math.sin(heading) * 40 + rand(-15, 15),
        life: 0,
        max: 0.4,
        size: rand(3, 7),
        drag: 2,
        color: pick(s.trail),
      });
    };

    const explode = (x: number, y: number) => {
      if (live.current.reducedMotion) return;
      const palette = live.current.ship?.trail ?? DEFAULT_TRAIL;
      rings.push({ x, y, life: 0, max: 0.45 });
      const count = 18;
      for (let i = 0; i < count; i++) {
        const angle = (TAU / count) * i + Math.random() * 0.4;
        const speed = rand(120, 400);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          max: 0.65,
          size: rand(2, 5),
          drag: 4.5,
          color: pick(palette),
        });
      }
      start();
    };

    const frame = (now: number) => {
      // A frame's timestamp can be slightly earlier than the performance.now()
      // taken when the loop was started, so dt must never go negative.
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;

      // Ease the ship round to its heading along the shortest arc.
      let turning = false;
      const s = live.current.ship;
      if (s && s.hotspot === "nose" && live.current.cursorActive) {
        const diff = ((ptr.target - ptr.angle + 540) % 360) - 180;
        if (Math.abs(diff) > 0.5) {
          ptr.angle += diff * Math.min(1, dt * 16);
          turning = true;
        } else {
          ptr.angle = ptr.target;
        }
        place();
      }

      if (dirty) {
        ctx.clearRect(0, 0, w, h);
        dirty = false;
      }

      if (particles.length || rings.length) {
        ctx.globalCompositeOperation = "lighter";
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          if (p.life >= p.max) {
            particles.splice(i, 1);
            continue;
          }
          const damp = Math.exp(-p.drag * dt);
          p.vx *= damp;
          p.vy *= damp;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const k = 1 - p.life / p.max;
          const r = Math.max(0, p.size * (0.25 + 0.75 * k));
          ctx.fillStyle = p.color;
          ctx.globalAlpha = k * 0.25;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2.4, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = k;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, TAU);
          ctx.fill();
          dirty = true;
        }
        for (let i = rings.length - 1; i >= 0; i--) {
          const ring = rings[i];
          ring.life += dt;
          if (ring.life >= ring.max) {
            rings.splice(i, 1);
            continue;
          }
          const k = ring.life / ring.max;
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = k < 0.5 ? "#00f0ff" : "#ff477e";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, Math.max(0, 6 + 76 * (1 - (1 - k) * (1 - k))), 0, TAU);
          ctx.stroke();
          dirty = true;
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }

      if (particles.length || rings.length || turning || dirty) raf = requestAnimationFrame(frame);
      else running = false;
    };

    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !live.current.cursorActive) return;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      if (!ptr.seen) {
        ptr.seen = true;
        ptr.lastX = ptr.x;
        ptr.lastY = ptr.y;
      }
      const dx = ptr.x - ptr.lastX;
      const dy = ptr.y - ptr.lastY;
      if (Math.hypot(dx, dy) > 3) {
        ptr.target = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        ptr.lastX = ptr.x;
        ptr.lastY = ptr.y;
        if (!live.current.reducedMotion && e.timeStamp - ptr.lastFlame > 22) {
          ptr.lastFlame = e.timeStamp;
          flame();
        }
        start();
      }
      place();

      const el = e.target instanceof Element ? e.target : null;
      const mode = el?.closest(TEXT_FIELD) ? "text" : el?.closest(HOVERABLE) ? "hover" : "idle";
      if (rocket.dataset.mode !== mode) rocket.dataset.mode = mode;
      if (rocket.dataset.visible !== "true") rocket.dataset.visible = "true";
    };

    const onLeave = () => {
      rocket.dataset.visible = "false";
    };

    // Clicking empty space sets off an explosion, as in the original.
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (!el || e.detail === 0 || el.closest(NO_BOOM)) return;
      audio.explosion();
      explode(e.clientX, e.clientY);
    };

    resize();
    fx.explode = explode;
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick);
    document.documentElement.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      fx.explode = () => {};
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="fx-canvas" aria-hidden="true" />
      <div ref={rocketRef} className="rocket" aria-hidden="true">
        {ship?.art}
      </div>
    </>
  );
}
