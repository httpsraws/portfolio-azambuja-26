import data from './motion.json';

/**
 * Motion page content.
 *
 * Content lives in motion.json — edit it through the admin
 * (npm run dev → http://localhost:3000/admin.html) or by hand.
 *
 * REEL — fill ONE of the fields to publish your reel:
 *   vimeoId:   '123456789'                (from https://vimeo.com/123456789)
 *   youtubeId: 'AbCdEfGhIjk'              (from https://youtu.be/AbCdEfGhIjk)
 *   src:       '/motion/reel-2027.mp4'    (file placed in /public/motion/)
 * While all are empty, the page shows a still "coming soon" frame (no clips repeated from the grid).
 */
export interface MotionReel {
  title: string;
  year: string;
  vimeoId?: string;
  youtubeId?: string;
  src?: string;
  poster?: string;
}

export const REEL = data.reel as MotionReel;

/** ai = AI-generated (Clash characters) · motion = motion design · film = hosted film (embed) */
export type MotionKind = 'ai' | 'motion' | 'film';

export interface MotionItem {
  id: string;
  title: string;
  titleEn?: string;
  subtitle?: string;
  subtitleEn?: string;
  year: string;
  kind: MotionKind;
  /** CSS aspect-ratio, e.g. '16 / 9' or '9 / 16' */
  ratio: string;
  /** Project to link to (PROJECTS id) */
  projectId?: string;
  /** Films: hosted embed */
  embed?: { provider: 'vimeo' | 'youtube'; id: string };
  /** Films: additional cuts of the same piece (shown as 01 · 02 … under the card) */
  moreEmbeds?: { provider: 'vimeo' | 'youtube'; id: string }[];
  /** Films: preview image/gif. Loops: the clip itself (mp4/webm/gif) */
  poster?: string;
  src?: string;
}

export const MOTION_ITEMS = data.items as MotionItem[];
