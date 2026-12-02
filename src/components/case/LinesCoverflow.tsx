import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Copy } from '../../data/caseStudies';

export interface LineGroup {
  /** Carousel strip: N square cards laid side by side in one image */
  src: string;
  cards: number;
  label: Copy;
}
export interface LineTab {
  label: Copy;
  text?: Copy;
  items: LineGroup[];
}

interface Card {
  src: string;
  n: number;
  k: number;
  label: string;
}

const STEP_DEG = 24;
const VISIBLE = 5;

const middleOf = (tab: LineTab) => Math.floor(tab.items.reduce((sum, g) => sum + g.cards, 0) / 2);

/**
 * Editorial lines viewer: the carousels' cards sit on a curved (convex) band — the centred
 * card faces the viewer, neighbours turn away and recede. It opens mid-way so it can be
 * browsed in both directions; the line filter sits centred underneath.
 */
export const LinesCoverflow: React.FC<{ tabs: LineTab[]; isPt: boolean }> = ({ tabs, isPt }) => {
  const [tab, setTab] = useState(0);
  const [active, setActive] = useState(() => middleOf(tabs[0]));
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(420);
  const t = (c: Copy) => (isPt ? c.pt : c.en);

  const cards: Card[] = useMemo(
    () =>
      tabs[tab].items.flatMap((g) =>
        Array.from({ length: g.cards }, (_, k) => ({ src: g.src, n: g.cards, k, label: t(g.label) }))
      ),
    [tabs, tab, isPt] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Card size follows the stage width
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize(Math.max(200, Math.min(440, entry.contentRect.width * 0.32))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const go = (i: number) => setActive(Math.max(0, Math.min(cards.length - 1, i)));
  const switchTab = (i: number) => {
    setTab(i);
    setActive(middleOf(tabs[i]));
  };

  // Drag / swipe
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > size * 0.35) {
      go(active + (dx < 0 ? 1 : -1));
      d.x = e.clientX;
      d.moved = true;
    }
  };
  const onPointerUp = () => {
    setTimeout(() => (drag.current = null), 0);
  };

  const R = size * 2.55;
  const current = cards[active];

  const arrow = (dir: -1 | 1) => (
    <button
      type="button"
      aria-label={dir < 0 ? (isPt ? 'Anterior' : 'Previous') : isPt ? 'Próximo' : 'Next'}
      onClick={() => go(active + dir)}
      disabled={dir < 0 ? active === 0 : active === cards.length - 1}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-current/25 transition-opacity hover:bg-current/5 disabled:opacity-30"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path d={dir < 0 ? 'M9 2L4 7l5 5' : 'M5 2l5 5-5 5'} stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </button>
  );

  return (
    <section className="pb-10 sm:pb-12 lg:pb-16">
      {/* Curved band */}
      <div
        ref={stageRef}
        className="relative select-none overflow-hidden outline-none"
        style={{ height: size + 80, perspective: `${size * 4}px`, touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(active + 1);
          if (e.key === 'ArrowLeft') go(active - 1);
        }}
        tabIndex={0}
        aria-roledescription="carousel"
        aria-label={t(tabs[tab].label)}
      >
        <div className="absolute left-1/2 top-1/2" style={{ transformStyle: 'preserve-3d' }}>
          {cards.map((c, i) => {
            const d = i - active;
            if (Math.abs(d) > VISIBLE) return null;
            const th = (d * STEP_DEG * Math.PI) / 180;
            const x = R * Math.sin(th);
            const z = R * Math.cos(th) - R;
            return (
              <button
                key={`${tab}-${i}`}
                type="button"
                aria-label={`${c.label} · ${c.k + 1}/${c.n}`}
                onClick={() => !drag.current?.moved && go(i)}
                className="absolute overflow-hidden rounded-[10px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: size,
                  height: size,
                  left: -size / 2,
                  top: -size / 2,
                  transform: `translate3d(${x}px,0,${z}px) rotateY(${d * STEP_DEG}deg)`,
                  opacity: Math.abs(d) === VISIBLE ? 0 : 1,
                  zIndex: 100 - Math.abs(d),
                  backgroundImage: `url("${encodeURI(c.src)}")`,
                  backgroundSize: `${c.n * 100}% 100%`,
                  backgroundPosition: `${c.n > 1 ? (c.k / (c.n - 1)) * 100 : 0}% 0`,
                  cursor: d === 0 ? 'default' : 'pointer',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Caption + arrows */}
      <div className="mt-2 flex items-center justify-center gap-4 px-5">
        {arrow(-1)}
        <p className="min-w-[220px] text-center text-[13px] leading-tight">
          <span className="font-medium">{current?.label}</span>
          <span className="ml-2 tabular-nums opacity-50">{current ? `${current.k + 1}/${current.n}` : ''}</span>
        </p>
        {arrow(1)}
      </div>

      {/* Line filter, centred under the band */}
      <div role="tablist" className="mt-8 flex flex-wrap justify-center gap-2 px-5">
        {tabs.map((tb, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => switchTab(i)}
            className={`rounded-full border px-4 py-2 text-[13px] font-medium tracking-[-0.01em] transition-colors sm:text-sm ${
              tab === i
                ? 'border-[#0d0d0d] bg-[#0d0d0d] text-white dark:border-white dark:bg-white dark:text-[#0d0d0d]'
                : 'border-current/20 opacity-70 hover:opacity-100'
            }`}
          >
            <span className="mr-2 tabular-nums opacity-50">{String(i + 1).padStart(2, '0')}</span>
            {t(tb.label)}
          </button>
        ))}
      </div>
      {tabs[tab].text && (
        <p key={tab} className="mx-auto mt-4 max-w-[560px] px-5 text-center text-[14px] leading-[1.5] opacity-70 lg:text-[15px]">
          {t(tabs[tab].text!)}
        </p>
      )}
    </section>
  );
};
