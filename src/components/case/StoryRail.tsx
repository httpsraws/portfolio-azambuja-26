import React, { useEffect, useRef } from 'react';

/**
 * Endless horizontal rail of 9:16 stories. Cards magnify towards the centre of the
 * viewport and shrink towards the edges, packed edge to edge, while the rail drifts.
 * It always drifts; press-and-hold drags it.
 */
export const StoryRail: React.FC<{ items: { src: string; alt: string }[] }> = ({ items }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || items.length === 0) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let raf = 0;
    let last = performance.now();
    let offset = 0;
    let dragX: number | null = null;

    const S_MIN = 0.42; // scale at the edges
    const SPEED = 38; // px of slot travel per second

    const frame = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (dragX === null && !reduced) offset += SPEED * dt;

      const width = wrap.clientWidth;
      const half = width / 2;
      // Slot width W (unscaled) and centre magnification M
      const M = width < 640 ? 1.9 : 2.3;
      const W = Math.max(96, Math.min(190, width * 0.11));
      const R = half / M; // slot distance at which a card reaches S_MIN
      const total = items.length * W;
      const k = (1 - S_MIN) / R;
      const G = (a: number) => (a <= R ? a - (k * a * a) / 2 : R - (k * R * R) / 2 + S_MIN * (a - R));

      for (let i = 0; i < items.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        // Slot position relative to the centre, wrapped into [-total/2, total/2)
        let u = (((i * W - offset) % total) + total) % total;
        if (u >= total / 2) u -= total;
        const a = Math.abs(u);
        const scale = a <= R ? 1 - k * a : S_MIN;
        const x = Math.sign(u) * G(a) * M;
        const w = W * M * scale * 0.97;
        el.style.width = `${w}px`;
        el.style.transform = `translate3d(${x - w / 2}px, -50%, 0)`;
        el.style.visibility = Math.abs(x) - w / 2 > half + 40 ? 'hidden' : 'visible';
      }
      wrap.style.height = `${W * M * (16 / 9) + 48}px`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Hover never pauses: only press-and-hold (drag) takes over, then it resumes on release
    const down = (e: PointerEvent) => {
      dragX = e.clientX;
      wrap.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (dragX === null) return;
      offset -= (e.clientX - dragX) * 0.6;
      dragX = e.clientX;
    };
    const up = () => (dragX = null);
    wrap.addEventListener('pointerdown', down);
    wrap.addEventListener('pointermove', move);
    wrap.addEventListener('pointerup', up);
    wrap.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(raf);
      wrap.removeEventListener('pointerdown', down);
      wrap.removeEventListener('pointermove', move);
      wrap.removeEventListener('pointerup', up);
      wrap.removeEventListener('pointercancel', up);
    };
  }, [items]);

  return (
    <section className="pb-10 sm:pb-12 lg:pb-16">
      <div ref={wrapRef} className="relative w-full cursor-grab select-none overflow-hidden active:cursor-grabbing" style={{ touchAction: 'pan-y', height: 640 }}>
        {items.map((it, i) => (
          <div
            key={i}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            className="absolute left-1/2 top-1/2 aspect-[9/16] overflow-hidden rounded-[10px] bg-neutral-200 will-change-transform dark:bg-neutral-800"
          >
            <img src={it.src} alt={it.alt} loading="lazy" draggable={false} className="block h-full w-full object-cover" />
          </div>
        ))}
      </div>
    </section>
  );
};
