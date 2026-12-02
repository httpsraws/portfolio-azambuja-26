import data from './caseStudies.json';

/**
 * Case-study content for projects rendered with the shared presentation pattern
 * (same structure as The Sandler Clause, Clash On Hold, Open Up and Volte a Ser Criança):
 *
 *   hero media → headline → [INSIGHT] / [IDEA] → blocks (media, statement, galleries…)
 *
 * Content lives in caseStudies.json — edit it through the admin
 * (npm run dev → http://localhost:3000/admin.html) or by hand.
 */

export interface Copy {
  pt: string;
  en: string;
}

export type CaseMedia =
  | { type: 'image'; src: string; alt: Copy; ratio?: string; bg?: string }
  | { type: 'video'; src: string; alt: Copy; ratio?: string; bg?: string }
  | { type: 'embed'; provider: 'vimeo' | 'youtube'; id: string; title: string; ratio: string; bg?: string };

export type CaseBlock =
  | { kind: 'media'; media: CaseMedia }
  | { kind: 'statement'; text: Copy; align?: 'left' | 'center'; spacing?: 'spacious' }
  /** Chapter opener: eyebrow + gradient title + body on a dark band */
  | { kind: 'chapter'; eyebrow: Copy; title: Copy; text: Copy; gradient: [string, string]; /** Original lockup (SVG) shown instead of the code-drawn diamond + title */ logo?: string; /** Band colour (default near-black) */ bg?: string; /** Hide the code-drawn diamond mark */ plain?: boolean }
  /** Section heading: small eyebrow + title + short text, for structuring long pages */
  | {
      kind: 'heading';
      eyebrow?: Copy;
      title: Copy;
      text?: Copy;
      /** Larger title (e.g. a stand-alone action within the project) */
      size?: 'lg';
      /** Larger supporting text */
      textSize?: 'lg';
      /** false hides the hairline above */
      divider?: boolean;
    }
  /** Icon set shown on uniform tiles */
  | { kind: 'icons'; items: { src: string; label?: Copy }[]; bg?: string }
  /** Results: large figures with a caption each */
  | { kind: 'stats'; eyebrow?: Copy; items: { value: string; label: Copy }[] }
  /** Editorial lines: tabs filter the line; each line's carousels (strips of N square cards) play on a curved band */
  | { kind: 'lines'; tabs: { label: Copy; text?: Copy; items: { src: string; cards: number; label: Copy }[] }[] }
  /** Endless magnifying rail of 9:16 stories */
  | { kind: 'stories'; items: CaseMedia[] }
  | { kind: 'gallery'; layout: 'stack' | 'padded' | 'grid2' | 'grid3' | 'grid4' | 'flush2' | 'flush3' | 'compare'; items: CaseMedia[]; /** Constrain grid width (e.g. pairs of vertical stories) */ narrow?: boolean; /** Rounded corners on each item */ rounded?: boolean }
  /** Email marketing sequences: each inner array is one email (header → body → footer) stacked seamlessly */
  | { kind: 'emails'; emails: CaseMedia[][]; /** Wide (desktop-width) emails: two per row, framed on a panel */ wide?: boolean };

export interface CaseStudy {
  hero: CaseMedia;
  headline: Copy;
  insight: { pt: string[]; en: string[] };
  idea: { pt: string[]; en: string[] };
  /** Branding projects: a single opening text shown instead of the [INSIGHT] / [IDEA] columns */
  intro?: { pt: string[]; en: string[] };
  /** Results shown beside the opening text */
  stats?: { eyebrow?: Copy; items: { value: string; label: Copy }[] };
  /** Relative widths of the INSIGHT / IDEA columns on desktop */
  columns?: [number, number];
  blocks: CaseBlock[];
}

export const CASE_STUDIES = data as unknown as Record<string, CaseStudy>;
