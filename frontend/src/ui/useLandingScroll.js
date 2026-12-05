import { useEffect, useRef, useState } from "react";

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Full-viewport eased section glide + directional viewport-entry reveal hook for LandingPage.
 * Keeps scroll animation mechanics cleanly separated from LandingPage's JSX content.
 */
export default function useLandingScroll(sections) {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState(sections[0]?.id || "hero");
  const [motionReady, setMotionReady] = useState(false);
  const scrollerRef = useRef(null);
  const scrollDirRef = useRef("down");
  const glideRef = useRef({
    raf: null,
    animating: false,
    index: 0,
    dir: 0,
    startedAt: 0,
    cooldownUntil: 0,
    wheelAccum: 0,
    wheelResetTimer: null,
  });

  function isDesktopSnapMode() {
    const scroller = scrollerRef.current;
    return Boolean(
      scroller &&
        scroller.scrollHeight > scroller.clientHeight + 4 &&
        window.innerWidth > 960 &&
        window.innerHeight >= 680
    );
  }

  function getNearestSectionIndex() {
    const scroller = scrollerRef.current;
    if (!scroller) return 0;
    const top = scroller.scrollTop;
    let bestIdx = 0;
    let bestDist = Infinity;
    sections.forEach((sec, i) => {
      const el = document.getElementById(sec.id);
      if (!el) return;
      const dist = Math.abs(el.offsetTop - top);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    });
    return bestIdx;
  }

  function glideToIndex(nextIndex) {
    const scroller = scrollerRef.current;
    const clamped = Math.max(0, Math.min(sections.length - 1, nextIndex));
    const targetSec = sections[clamped];
    const targetEl = document.getElementById(targetSec.id);
    if (!scroller || !targetEl) return;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const g = glideRef.current;
    const currentIdx = isDesktopSnapMode() ? getNearestSectionIndex() : g.index;

    if (clamped !== currentIdx) {
      scrollDirRef.current = clamped > currentIdx ? "down" : "up";
    }

    if (!isDesktopSnapMode() || reduceMotion) {
      g.index = clamped;
      setActiveSection(targetSec.id);
      targetEl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      return;
    }

    if (g.raf !== null) {
      cancelAnimationFrame(g.raf);
      g.raf = null;
    }

    const startY = scroller.scrollTop;
    const targetY = targetEl.offsetTop;
    const distance = targetY - startY;
    const jumps = Math.max(1, Math.abs(clamped - currentIdx));

    g.index = clamped;
    g.dir = Math.sign(distance);
    setActiveSection(targetSec.id);

    if (Math.abs(distance) < 2) {
      scroller.scrollTop = targetY;
      g.animating = false;
      return;
    }

    const duration = Math.min(1020, 780 + (jumps - 1) * 100);
    const startTime = performance.now();
    g.animating = true;
    g.startedAt = startTime;
    g.cooldownUntil = startTime + duration + 110;

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      scroller.scrollTop = startY + distance * easeInOutCubic(t);
      if (t < 1) {
        g.raf = requestAnimationFrame(step);
      } else {
        scroller.scrollTop = targetY;
        if (!targetEl.dataset.enter) targetEl.dataset.enter = scrollDirRef.current;
        g.raf = null;
        g.animating = false;
      }
    }
    g.raf = requestAnimationFrame(step);
  }

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const isContainerScrollable = () => scroller.scrollHeight > scroller.clientHeight + 4;

    let rafId = null;
    let lastTop = scroller.scrollTop || window.scrollY;
    function updateScroll() {
      rafId = null;
      if (isContainerScrollable()) {
        const cur = scroller.scrollTop;
        if (!glideRef.current.animating && Math.abs(cur - lastTop) > 2) {
          scrollDirRef.current = cur > lastTop ? "down" : "up";
        }
        lastTop = cur;
        const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
        scroller.style.setProperty("--pp-scroll", Math.min(1, Math.max(0, cur / max)).toFixed(4));
        setScrolled(cur > 20);
      } else {
        const cur = window.scrollY;
        if (Math.abs(cur - lastTop) > 2) {
          scrollDirRef.current = cur > lastTop ? "down" : "up";
        }
        lastTop = cur;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scroller.style.setProperty("--pp-scroll", Math.min(1, Math.max(0, cur / max)).toFixed(4));
        setScrolled(cur > 20);
      }
    }
    function onScroll() {
      if (rafId === null) rafId = requestAnimationFrame(updateScroll);
    }
    updateScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    function onResize() {
      onScroll();
      if (isDesktopSnapMode() && !glideRef.current.animating) {
        const sec = sections[glideRef.current.index];
        const el = sec && document.getElementById(sec.id);
        if (el) scroller.scrollTop = el.offsetTop;
      }
    }
    window.addEventListener("resize", onResize, { passive: true });

    function onWheel(e) {
      if (e.ctrlKey || reduceMotion || !isDesktopSnapMode()) return;
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;

      e.preventDefault();
      const dy =
        e.deltaMode === 1
          ? e.deltaY * 32
          : e.deltaMode === 2
          ? e.deltaY * window.innerHeight
          : e.deltaY;
      const dir = Math.sign(dy);
      if (!dir) return;

      const g = glideRef.current;
      const now = performance.now();

      if (g.animating || now < g.cooldownUntil) {
        const reversing = dir !== g.dir && now - g.startedAt > 320 && Math.abs(dy) > 16;
        if (!reversing) return;
      }

      g.wheelAccum += dy;
      if (g.wheelResetTimer) clearTimeout(g.wheelResetTimer);
      g.wheelResetTimer = setTimeout(() => {
        g.wheelAccum = 0;
      }, 150);

      if (Math.abs(g.wheelAccum) >= 24) {
        const stepDir = Math.sign(g.wheelAccum);
        g.wheelAccum = 0;
        const baseIdx = g.animating ? g.index : getNearestSectionIndex();
        const target = Math.max(0, Math.min(sections.length - 1, baseIdx + stepDir));
        if (target !== baseIdx) glideToIndex(target);
      }
    }
    scroller.addEventListener("wheel", onWheel, { passive: false });

    function onKeyDown(e) {
      if (reduceMotion || !isDesktopSnapMode()) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (document.activeElement?.getAttribute("role") === "tab") return;

      const baseIdx = glideRef.current.animating ? glideRef.current.index : getNearestSectionIndex();
      if (e.key === "PageDown" || (e.key === "ArrowDown" && !document.activeElement?.classList.contains("pp-tag-canvas"))) {
        if (baseIdx < sections.length - 1) {
          e.preventDefault();
          glideToIndex(baseIdx + 1);
        }
      } else if (e.key === "PageUp" || (e.key === "ArrowUp" && !document.activeElement?.classList.contains("pp-tag-canvas"))) {
        if (baseIdx > 0) {
          e.preventDefault();
          glideToIndex(baseIdx - 1);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);

    const obsRoot = isContainerScrollable() ? scroller : null;
    const sectionEls = sections.map((s) => document.getElementById(s.id)).filter(Boolean);

    if (reduceMotion) {
      sectionEls.forEach((el) => {
        el.dataset.enter = "down";
      });
    } else {
      setMotionReady(true);
      const firstEl = sectionEls[0];
      if (firstEl) firstEl.dataset.enter = "down";
    }

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const minRatio = isDesktopSnapMode() ? 0.2 : 0.06;
        entries.forEach((entry) => {
          const el = entry.target;
          if (!reduceMotion) {
            if (entry.isIntersecting && entry.intersectionRatio >= minRatio) {
              if (!el.dataset.enter) el.dataset.enter = scrollDirRef.current;
            } else if (!entry.isIntersecting) {
              delete el.dataset.enter;
            }
          }
        });

        if (glideRef.current.animating) return;
        const visible = entries
          .filter((e) => e.isIntersecting && e.intersectionRatio >= 0.45)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          const id = visible[0].target.id;
          const idx = sections.findIndex((s) => s.id === id);
          if (idx !== -1) glideRef.current.index = idx;
          setActiveSection(id);
        }
      },
      { root: obsRoot, threshold: [0, 0.06, 0.2, 0.45, 0.7] }
    );
    sectionEls.forEach((s) => sectionObserver.observe(s));

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (glideRef.current.raf !== null) cancelAnimationFrame(glideRef.current.raf);
      if (glideRef.current.wheelResetTimer) clearTimeout(glideRef.current.wheelResetTimer);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      sectionObserver.disconnect();
    };
  }, []);

  function scrollToSection(id) {
    const idx = sections.findIndex((s) => s.id === id);
    if (idx !== -1) glideToIndex(idx);
  }

  return { scrollerRef, scrolled, activeSection, motionReady, scrollToSection };
}
