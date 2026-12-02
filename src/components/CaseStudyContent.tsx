import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { CaseBlock, CaseMedia, CaseStudy } from '../data/caseStudies';
import { LinesCoverflow } from './case/LinesCoverflow';
import { StoryRail } from './case/StoryRail';

interface CaseStudyContentProps {
  study: CaseStudy;
  language: Language;
}

const embedSrc = (provider: 'vimeo' | 'youtube', id: string) =>
  provider === 'vimeo'
    ? `https://player.vimeo.com/video/${id}?title=0&byline=0&portrait=0&badge=0&autopause=0`
    : `https://www.youtube.com/embed/${id}?rel=0`;

/** '9 / 16' → 0.5625 */
const ratioValue = (ratio: string) => {
  const [w, h] = ratio.split('/').map((n) => parseFloat(n));
  return w && h ? w / h : 16 / 9;
};
const isPortrait = (ratio: string) => ratioValue(ratio) < 1;

const AnimatedStatValue: React.FC<{ value: string }> = ({ value }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);
  const match = value.match(/^(\D*)([\d.,]+)(.*)$/);
  const target = match ? Number(match[2].replace(',', '.')) : null;
  const [count, setCount] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node || target === null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(target);
      return;
    }

    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || started.current) return;
      started.current = true;
      observer.disconnect();
      const start = performance.now();
      const duration = 1500;
      const tick = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.round(target * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.35 });

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target]);

  if (!match || target === null) return <span>{value}</span>;
  const formatted = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: match[2].includes('.') || match[2].includes(',') ? 1 : 0,
  }).format(count);
  return <span ref={ref} aria-label={value}>{match[1]}{formatted}{match[3]}</span>;
};

/** A single media item, edge-to-edge unless it's a portrait film (then framed and centred). */
const Media: React.FC<{ media: CaseMedia; isPt: boolean; inGrid?: boolean }> = ({ media, isPt, inGrid = false }) => {
  if (media.type === 'embed') {
    const portrait = isPortrait(media.ratio);
    const frame = (
      <div className="relative w-full overflow-hidden bg-black" style={{ aspectRatio: media.ratio }}>
        <iframe
          src={embedSrc(media.provider, media.id)}
          title={media.title}
          allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    );
    if (!portrait || inGrid) return frame;
    return (
      <div
        className="flex w-full justify-center bg-neutral-100 px-5 py-10 sm:px-8 sm:py-12 lg:p-16 dark:bg-neutral-900"
        style={media.bg ? { backgroundColor: media.bg } : undefined}
      >
        <div className="w-full" style={{ maxWidth: `calc(min(78vh, 900px) * ${ratioValue(media.ratio).toFixed(4)})` }}>
          {frame}
        </div>
      </div>
    );
  }

  const alt = isPt ? media.alt.pt : media.alt.en;
  const wrapStyle: React.CSSProperties = {
    ...(media.ratio ? { aspectRatio: media.ratio } : {}),
    ...(media.bg ? { backgroundColor: media.bg } : {}),
  };
  const fill = media.ratio ? 'h-full w-full object-cover' : 'block h-auto w-full';

  return (
    <figure className="w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900" style={wrapStyle}>
      {media.type === 'video' ? (
        <video src={media.src} autoPlay loop muted playsInline preload="metadata" aria-label={alt} className={fill} />
      ) : (
        <img src={media.src} alt={alt} loading="lazy" className={fill} />
      )}
    </figure>
  );
};

const Block: React.FC<{ block: CaseBlock; isPt: boolean }> = ({ block, isPt }) => {
  if (block.kind === 'media') return <Media media={block.media} isPt={isPt} />;

  if (block.kind === 'statement') {
    const centered = block.align === 'center';
    return (
      <section className={`px-5 ${block.spacing === 'spacious' ? 'py-16 sm:px-8 sm:py-20 lg:p-24' : 'py-10 sm:px-8 sm:py-12 lg:p-16'} ${centered ? 'flex justify-center' : ''}`}>
        <p
          className={`text-[clamp(1.5rem,2.78vw,2.5rem)] leading-[1.2] tracking-[-0.025em] ${
            centered ? 'max-w-[1137px] text-center' : ''
          }`}
        >
          {isPt ? block.text.pt : block.text.en}
        </p>
      </section>
    );
  }

  if (block.kind === 'heading') {
    // Section opener: eyebrow + title on the left, short supporting text on the right
    const lgTitle = block.size === 'lg';
    const lgText = block.textSize === 'lg';
    const divider = block.divider !== false;
    return (
      <section className={`px-5 pb-6 sm:px-8 sm:pb-8 lg:px-16 lg:pb-10 ${divider ? 'pt-14 sm:pt-16 lg:pt-24' : 'pt-4 sm:pt-6 lg:pt-8'}`}>
        <div className={`grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 ${divider ? 'border-t border-current/15 pt-6 lg:pt-8' : ''}`}>
          <div>
            {block.eyebrow && (
              <p className="mb-3 text-xs font-bold uppercase tracking-wide opacity-60">
                {isPt ? block.eyebrow.pt : block.eyebrow.en}
              </p>
            )}
            <h2
              className={
                lgTitle
                  ? 'text-[clamp(2rem,3.6vw,3.25rem)] leading-[1] tracking-[-0.035em]'
                  : 'text-[clamp(1.5rem,2.4vw,2.125rem)] leading-[1.1] tracking-[-0.025em]'
              }
            >
              {isPt ? block.title.pt : block.title.en}
            </h2>
          </div>
          {block.text && (
            <p
              className={
                lgText
                  ? 'max-w-[680px] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-[1.4] tracking-[-0.01em] opacity-90 lg:pt-7'
                  : 'max-w-[620px] text-[15px] leading-[1.5] opacity-80 lg:pt-7 lg:text-base'
              }
            >
              {isPt ? block.text.pt : block.text.en}
            </p>
          )}
        </div>
      </section>
    );
  }

  if (block.kind === 'lines') return <LinesCoverflow tabs={block.tabs} isPt={isPt} />;

  if (block.kind === 'icons') {
    return (
      <section className="px-5 pb-10 sm:px-8 sm:pb-12 lg:px-16 lg:pb-16">
        <ul className="grid grid-cols-2 gap-5 sm:gap-[29px] lg:grid-cols-4">
          {block.items.map((icon, i) => (
            <li key={i} className="flex flex-col gap-3">
              <div
                className="grid aspect-square place-items-center rounded-[10px]"
                style={{ backgroundColor: block.bg ?? '#001f66' }}
              >
                <img src={icon.src} alt={icon.label ? (isPt ? icon.label.pt : icon.label.en) : ''} className="h-[38%] w-[38%] object-contain" draggable={false} />
              </div>
              {icon.label && <span className="text-[13px] opacity-70">{isPt ? icon.label.pt : icon.label.en}</span>}
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (block.kind === 'stories') {
    return (
      <StoryRail
        items={block.items
          .filter((m): m is Extract<CaseMedia, { type: 'image' }> => m.type === 'image')
          .map((m) => ({ src: m.src, alt: isPt ? m.alt.pt : m.alt.en }))}
      />
    );
  }

  if (block.kind === 'stats') {
    return (
      <section className="px-5 py-10 sm:px-8 sm:py-12 lg:px-16 lg:py-16">
        <div className="border-t border-current/15 pt-6 lg:pt-8">
          {block.eyebrow && (
            <p className="mb-8 text-xs font-bold uppercase tracking-wide opacity-60 lg:mb-10">
              {isPt ? block.eyebrow.pt : block.eyebrow.en}
            </p>
          )}
          <dl className={`grid grid-cols-1 gap-10 sm:gap-8 ${block.items.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            {block.items.map((item, i) => (
              <div key={i} className="flex flex-col gap-3">
                <dt className="text-[clamp(3.5rem,8vw,7rem)] font-medium leading-[0.85] tracking-[-0.05em]">{item.value}</dt>
                <dd className="max-w-[340px] text-[15px] leading-[1.4] opacity-80 lg:text-base">{isPt ? item.label.pt : item.label.en}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    );
  }

  if (block.kind === 'chapter') {
    // Sub-brand opener: always on the brand's dark ground so each academy's palette reads true
    const [from, to] = block.gradient;
    return (
      <section className="bg-[#11141b] px-5 py-16 text-white sm:px-8 sm:py-20 lg:p-24" style={block.bg ? { backgroundColor: block.bg } : undefined}>
        {block.logo ? (
          <h2>
            <img
              src={block.logo}
              alt={`${isPt ? block.eyebrow.pt : block.eyebrow.en} ${isPt ? block.title.pt : block.title.en}`}
              className="block h-[clamp(64px,8.5vw,128px)] w-auto max-w-full"
              draggable={false}
            />
          </h2>
        ) : (
        <div className="flex items-center gap-5 sm:gap-7">
          {!block.plain && (<span
            aria-hidden
            className="size-12 shrink-0 rotate-45 rounded-[22%] sm:size-16 lg:size-20"
            style={{ background: `conic-gradient(from 45deg, ${from}, ${to}, ${from}, ${to}, ${from})` }}
          />)}
          <h2 className="flex flex-col">
            <span className="mb-1 text-[11px] font-medium uppercase tracking-[0.5em] text-white/70 sm:text-xs lg:text-sm">
              {isPt ? block.eyebrow.pt : block.eyebrow.en}
            </span>
            <span
              className="bg-clip-text pb-[0.08em] text-[clamp(2.25rem,6vw,5.5rem)] font-bold uppercase leading-[0.9] tracking-[-0.035em] text-transparent"
              style={{ backgroundImage: `linear-gradient(90deg, ${to}, ${from})` }}
            >
              {isPt ? block.title.pt : block.title.en}
            </span>
          </h2>
        </div>
        )}
        <p className="mt-10 max-w-[1137px] text-[clamp(1.25rem,2.2vw,2rem)] leading-[1.25] tracking-[-0.02em] text-white/85 sm:mt-12 lg:mt-16">
          {isPt ? block.text.pt : block.text.en}
        </p>
      </section>
    );
  }

  if (block.kind === 'emails') {
    if (block.wide) {
      // Desktop-width emails: each one stacked seamlessly, framed like a message on a soft panel
      return (
        <section className="px-5 pb-10 sm:px-8 sm:pb-12 lg:px-16 lg:pb-16">
          <div className="grid grid-cols-1 items-start gap-6 rounded-sm bg-neutral-100 p-5 sm:p-8 md:grid-cols-2 lg:gap-10 lg:p-14 dark:bg-neutral-900">
            {block.emails.map((parts, i) => (
              <div key={i} className="overflow-hidden rounded-md shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)]">
                {parts.map((part, j) =>
                  part.type === 'image' ? (
                    <img key={j} src={part.src} alt={isPt ? part.alt.pt : part.alt.en} loading="lazy" className="block h-auto w-full" />
                  ) : (
                    <Media key={j} media={part} isPt={isPt} />
                  )
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }
    // Each email is header → body → footer with a slight gap between pieces; whole sequence side by side
    return (
      <section className="flex justify-center px-5 pb-10 sm:px-8 sm:pb-12 lg:px-16 lg:pb-16">
        <div className={`grid w-full grid-cols-1 items-start gap-8 sm:grid-cols-2 sm:gap-6 lg:gap-5 ${block.emails.length >= 4 ? 'lg:grid-cols-4' : 'lg:max-w-[50%]'}`}>
          {block.emails.map((parts, i) => (
            <div key={i} className="flex flex-col gap-1.5 sm:gap-2">
              {parts.map((part, j) => <Media key={j} media={part} isPt={isPt} />)}
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Galleries
  if (block.layout === 'stack') {
    return (
      <div className="grid grid-cols-1 gap-0">
        {block.items.map((item, i) => <Media key={i} media={item} isPt={isPt} />)}
      </div>
    );
  }
  if (block.layout === 'padded') {
    return (
      <section className="flex flex-col gap-10 px-5 py-10 sm:gap-12 sm:px-8 sm:py-12 lg:gap-16 lg:p-16">
        {block.items.map((item, i) => <Media key={i} media={item} isPt={isPt} />)}
      </section>
    );
  }
  if (block.layout === 'flush3') {
    // Continuous carousel: panels glued together, inside the page margins
    return (
      <section className="px-5 py-10 sm:px-8 sm:py-12 lg:px-16 lg:py-16">
        <div className="grid grid-cols-3 gap-0">
          {block.items.map((item, i) => <Media key={i} media={item} isPt={isPt} inGrid />)}
        </div>
      </section>
    );
  }
  if (block.layout === 'flush2') {
    // Side by side, no gap, equal height (cover-cropped to the taller one's box)
    return (
      <div className="grid grid-cols-2 gap-0">
        {block.items.map((item, i) =>
          item.type === 'image' ? (
            <figure key={i} className="h-full w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900">
              <img src={item.src} alt={isPt ? item.alt.pt : item.alt.en} loading="lazy" className="block h-full w-full object-cover" />
            </figure>
          ) : (
            <Media key={i} media={item} isPt={isPt} inGrid />
          )
        )}
      </div>
    );
  }
  if (block.layout === 'compare') {
    // Before → after, labelled and given room to breathe
    const labels = isPt ? ['[ANTES]', '[DEPOIS]'] : ['[BEFORE]', '[AFTER]'];
    return (
      <section className="grid grid-cols-1 gap-10 px-5 py-10 sm:grid-cols-2 sm:gap-8 sm:px-8 sm:py-12 lg:gap-12 lg:p-16">
        {block.items.map((item, i) => (
          <div key={i} className="flex flex-col gap-4">
            <span className={`text-xs font-bold uppercase tracking-wide ${i === 0 ? 'opacity-50' : ''}`}>{labels[i] ?? ''}</span>
            <Media media={item} isPt={isPt} inGrid />
          </div>
        ))}
      </section>
    );
  }
  const cols =
    block.layout === 'grid4' ? 'grid-cols-2 lg:grid-cols-4' : block.layout === 'grid3' ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
  const hasPortraitFilms = block.items.some((item) => item.type === 'embed' && isPortrait(item.ratio));
  return (
    <section className="flex justify-center px-5 pb-10 sm:px-8 sm:pb-12 lg:px-16 lg:pb-16">
      <div className={`grid w-full grid-cols-1 items-start gap-5 sm:gap-[29px] ${cols} ${hasPortraitFilms ? 'max-w-[1024px]' : ''} ${block.narrow ? 'max-w-[760px]' : ''}`}>
        {block.items.map((item, i) =>
          block.rounded ? (
            <div key={i} className="overflow-hidden rounded-[10px]">
              <Media media={item} isPt={isPt} inGrid />
            </div>
          ) : (
            <Media key={i} media={item} isPt={isPt} inGrid />
          )
        )}
      </div>
    </section>
  );
};

/**
 * Shared project presentation pattern:
 * hero media → headline → [INSIGHT] / [IDEA] → content blocks.
 */
export const CaseStudyContent: React.FC<CaseStudyContentProps> = ({ study, language }) => {
  const isPt = language === 'pt';
  const [a, b] = study.columns ?? [1, 1];
  const insight = isPt ? study.insight.pt : study.insight.en;
  const idea = isPt ? study.idea.pt : study.idea.en;
  const headline = (
    <h1 className="max-w-[979px] text-[clamp(2.25rem,5vw,5rem)] leading-[0.9] tracking-[-0.045em]">
      {(isPt ? study.headline.pt : study.headline.en).split('\n').map((line, i) => (
        <React.Fragment key={i}>
          {i > 0 && <br />}
          {line}
        </React.Fragment>
      ))}
    </h1>
  );
  const intro = study.intro ? (
    <div className="max-w-[860px] space-y-5 text-[17px] leading-[1.5] lg:text-lg">
      {(isPt ? study.intro.pt : study.intro.en).map((p, i) => <p key={i}>{p}</p>)}
    </div>
  ) : null;
  const results = study.stats ? (
    <aside className="pt-0">
      {study.stats.eyebrow && (
        <p className="mb-6 text-xs font-bold uppercase tracking-wide opacity-60">
          {isPt ? study.stats.eyebrow.pt : study.stats.eyebrow.en}
        </p>
      )}
      <dl className="grid grid-cols-1 gap-8 lg:gap-10">
        {study.stats.items.map((item, i) => (
          <div key={i} className="flex flex-col gap-2">
            <dt className="text-[clamp(5rem,9vw,10rem)] font-medium leading-[0.78] tracking-[-0.06em]"><AnimatedStatValue value={item.value} /></dt>
            <dd className="max-w-[420px] text-[15px] leading-[1.4] opacity-80 lg:text-base">{isPt ? item.label.pt : item.label.en}</dd>
          </div>
        ))}
      </dl>
    </aside>
  ) : null;
  const insightIdea = (
    <div
      className="grid grid-cols-1 gap-8 text-[15px] leading-[1.45] sm:gap-10 lg:gap-16 lg:text-base lg:[grid-template-columns:var(--cs-cols)]"
      style={{ '--cs-cols': `minmax(0, ${a}fr) minmax(0, ${b}fr)` } as React.CSSProperties}
    >
      <section>
        <h2 className="mb-4 text-xs font-bold uppercase tracking-wide">[INSIGHT]</h2>
        <div className="space-y-4">{insight.map((p, i) => <p key={i}>{p}</p>)}</div>
      </section>
      <section>
        <h2 className="mb-4 text-xs font-bold uppercase tracking-wide">{isPt ? '[IDEIA]' : '[IDEA]'}</h2>
        <div className="space-y-4">{idea.map((p, i) => <p key={i}>{p}</p>)}</div>
      </section>
    </div>
  );

  return (
    <article className="w-full overflow-hidden bg-white text-[#0d0d0d] dark:bg-[#0d0d0d] dark:text-white">
      <Media media={study.hero} isPt={isPt} />

      {study.intro && study.stats ? (
        <section className="grid grid-cols-1 items-start gap-10 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-[clamp(5rem,8vw,10rem)] lg:gap-y-12 lg:p-16">
          <div className="flex flex-col gap-10 lg:gap-[53px]">
            {headline}
            {intro}
          </div>
          {results}
        </section>
      ) : (
      <section className="flex flex-col gap-10 px-5 py-10 sm:gap-12 sm:px-8 sm:py-12 lg:gap-[53px] lg:p-16">
        {headline}
        {study.intro ? intro : insightIdea}
      </section>
      )}

      {study.blocks.map((block, i) => <Block key={i} block={block} isPt={isPt} />)}
    </article>
  );
};
