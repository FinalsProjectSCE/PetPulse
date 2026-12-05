import { useEffect, useRef } from "react";

/**
 * High-DPI 60fps canvas particle stream for AuthPage.
 * Arcs luminous particles from the active form input across the curved seam
 * straight into the matching target slot on the left credential preview card.
 * Automatically sleeps when idle (0% CPU) and respects prefers-reduced-motion.
 */
export default function useAuthParticles({ mode, role }) {
  const splitRef = useRef(null);
  const canvasRef = useRef(null);
  const spineRef = useRef(null);
  const targetsRef = useRef({});
  const sysRef = useRef({
    particles: [],
    sparks: [],
    filaments: [],
    raf: null,
    lastEmit: 0,
  });

  useEffect(() => {
    const split = splitRef.current;
    const canvas = canvasRef.current;
    if (!split || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      const rect = split.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(split);
    resize();

    return () => {
      ro.disconnect();
      const sys = sysRef.current;
      if (sys.raf !== null) {
        cancelAnimationFrame(sys.raf);
        sys.raf = null;
      }
      sys.particles = [];
      sys.sparks = [];
      sys.filaments = [];
    };
  }, []);

  function runLoop() {
    const sys = sysRef.current;
    if (sys.raf !== null) return;
    const canvas = canvasRef.current;
    const split = splitRef.current;
    if (!canvas || !split) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function tick(now) {
      const rect = split.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      // 1. Subtle glowing bezier filaments linking input -> target
      for (let i = sys.filaments.length - 1; i >= 0; i--) {
        const f = sys.filaments[i];
        const age = (now - f.born) / f.life;
        if (age >= 1) {
          sys.filaments.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(age * Math.PI) * 0.22;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(f.sx, f.sy);
        ctx.quadraticCurveTo(f.cx, f.cy, f.ex, f.ey);
        const grad = ctx.createLinearGradient(f.sx, f.sy, f.ex, f.ey);
        grad.addColorStop(0, f.colorA);
        grad.addColorStop(0.5, f.colorB);
        grad.addColorStop(1, f.colorA);
        ctx.strokeStyle = grad;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Traveling bezier particles with luminous comet tails
      for (let i = sys.particles.length - 1; i >= 0; i--) {
        const p = sys.particles[i];
        if (now < p.start) continue;
        const rawT = (now - p.start) / p.duration;
        if (rawT >= 1) {
          for (let s = 0; s < 4; s++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.7 + Math.random() * 1.4;
            sys.sparks.push({
              x: p.ex,
              y: p.ey,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              born: now,
              life: 280 + Math.random() * 140,
              color: p.color,
              r: 1.5 + Math.random() * 1.1,
            });
          }
          if (p.isLead && p.targetEl?.animate) {
            p.targetEl.animate(
              [
                { filter: "brightness(1)", textShadow: "0 0 0 transparent" },
                { filter: "brightness(1.38)", textShadow: `0 0 14px ${p.glow}` },
                { filter: "brightness(1)", textShadow: "0 0 0 transparent" },
              ],
              { duration: 420, easing: "ease-out" }
            );
          }
          sys.particles.splice(i, 1);
          continue;
        }

        const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        const inv = 1 - t;
        const x = inv * inv * p.sx + 2 * inv * t * p.cx + t * t * p.ex;
        const y = inv * inv * p.sy + 2 * inv * t * p.cy + t * t * p.ey;

        p.trail.push({ x, y });
        if (p.trail.length > 7) p.trail.shift();

        for (let k = 1; k < p.trail.length; k++) {
          const prev = p.trail[k - 1];
          const curr = p.trail[k];
          const frac = k / p.trail.length;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = frac * 0.52 * Math.sin(rawT * Math.PI);
          ctx.lineWidth = p.size * frac * 1.3;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        ctx.save();
        ctx.globalAlpha = Math.min(1, Math.sin(rawT * Math.PI) * 1.8);
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = 12;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Landing micro-sparks
      for (let i = sys.sparks.length - 1; i >= 0; i--) {
        const sp = sys.sparks[i];
        const age = (now - sp.born) / sp.life;
        if (age >= 1) {
          sys.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        ctx.save();
        ctx.globalAlpha = (1 - age) * 0.85;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * (1 - age * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (sys.particles.length > 0 || sys.sparks.length > 0 || sys.filaments.length > 0) {
        sys.raf = requestAnimationFrame(tick);
      } else {
        sys.raf = null;
        spineRef.current?.classList.remove("is-streaming");
      }
    }

    sys.raf = requestAnimationFrame(tick);
  }

  function emitFieldParticles(field, sourceEl, nextRole) {
    if (window.innerWidth <= 980) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    const split = splitRef.current;
    if (!split || !sourceEl) return;

    const sys = sysRef.current;
    const now = performance.now();
    if (field !== "role" && now - sys.lastEmit < 45) return;
    sys.lastEmit = now;

    const vetMode = mode === "register" && (nextRole ?? role) === "VETERINARIAN";

    let targetKey = "name";
    if (field === "first_name" || field === "last_name") targetKey = "name";
    else if (field === "clinic_name") targetKey = "meta";
    else if (field === "username") targetKey = mode === "register" ? "meta" : "name";
    else if (field === "license_number") targetKey = "row1";
    else if (field === "role") targetKey = "seal";
    else if (field === "email") targetKey = "row2";
    else if (field === "phone_number") targetKey = "contact";
    else if (field === "password" || field === "password_confirm") targetKey = "security";

    const targetEl = targetsRef.current[targetKey] || targetsRef.current.name;
    if (!targetEl) return;

    const stageRect = split.getBoundingClientRect();
    const fromRect = sourceEl.getBoundingClientRect();
    const toRect = targetEl.getBoundingClientRect();

    const sx = fromRect.left - stageRect.left + 10;
    const sy = fromRect.top - stageRect.top + fromRect.height * 0.5;
    const ex = toRect.left - stageRect.left + Math.min(toRect.width * 0.55, 110);
    const ey = toRect.top - stageRect.top + toRect.height * 0.5;
    const midX = (sx + ex) * 0.5;
    const baseArc = (sy + ey) * 0.5 - 38;

    const palette =
      vetMode || field === "license_number" || field === "clinic_name"
        ? [
            { color: "#5eead4", glow: "rgba(94, 234, 212, 0.85)" },
            { color: "#f3d58c", glow: "rgba(243, 213, 140, 0.8)" },
          ]
        : [
            { color: "#f3d58c", glow: "rgba(243, 213, 140, 0.85)" },
            { color: "#e8784e", glow: "rgba(232, 120, 78, 0.8)" },
          ];

    sys.filaments.push({
      sx,
      sy,
      cx: midX,
      cy: baseArc,
      ex,
      ey,
      born: now,
      life: 620,
      colorA: palette[0].color,
      colorB: palette[1].color,
    });

    const count = field === "role" ? 9 : 4;
    for (let i = 0; i < count; i++) {
      const swatch = palette[i % palette.length];
      sys.particles.push({
        sx: sx + (Math.random() - 0.5) * 10,
        sy: sy + (Math.random() - 0.5) * 14,
        cx: midX + (Math.random() - 0.5) * 56,
        cy: baseArc + (Math.random() - 0.5) * 68,
        ex: ex + (Math.random() - 0.5) * 18,
        ey: ey + (Math.random() - 0.5) * 10,
        start: now + i * 24,
        duration: 540 + Math.random() * 190,
        size: i === 0 ? 3.2 : 1.9 + Math.random() * 1.4,
        color: swatch.color,
        glow: swatch.glow,
        trail: [],
        isLead: i === 0,
        targetEl,
      });
    }

    spineRef.current?.classList.add("is-streaming");
    runLoop();
  }

  return { splitRef, canvasRef, spineRef, targetsRef, emitFieldParticles };
}
