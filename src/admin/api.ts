import type { Project } from '../types';
import type { CaseStudy } from '../data/caseStudies';
import type { MotionItem, MotionReel } from '../data/motion';

export interface ProjectsFile {
  featured: string[];
  projects: Project[];
}

export interface MotionFile {
  reel: MotionReel;
  items: MotionItem[];
}

export interface AdminData {
  projects: ProjectsFile;
  caseStudies: Record<string, CaseStudy>;
  motion: MotionFile;
}

export type DataName = keyof AdminData;

export interface FileEntry {
  name: string;
  path: string;
  dir: boolean;
  size: number;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Erro ${res.status}`);
  return body as T;
}

export const loadData = () => request<AdminData>('/__admin/data');

export const saveData = (name: DataName, value: unknown) =>
  request<{ ok: true }>(`/__admin/data/${name}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });

export const listFiles = (dir: string) =>
  request<{ dir: string; entries: FileEntry[] }>(`/__admin/files?dir=${encodeURIComponent(dir)}`);

export const deleteFile = (sitePath: string) =>
  request<{ ok: true }>(`/__admin/file?path=${encodeURIComponent(sitePath)}`, { method: 'DELETE' });

/** Uploads a file into a public/ folder and returns its site path (e.g. "/covers/foo.jpg"). */
export async function uploadFile(file: File, dir: string): Promise<string> {
  const target = `${dir.replace(/\/+$/, '')}/${safeFileName(file.name)}`;
  const { path } = await request<{ path: string }>(`/__admin/upload?path=${encodeURIComponent(target)}`, {
    method: 'POST',
    body: file,
  });
  return path;
}

/** Strip accents and characters that break URLs, keep the extension. */
export function safeFileName(name: string) {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot).toLowerCase() : '';
  const clean = base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w.\- ]+/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return (clean || 'arquivo') + ext;
}

export function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Folder that holds most of a list of media paths, e.g. "/projects/01 - Bacio Zero". */
export function commonFolder(paths: (string | undefined)[], fallback: string) {
  const counts = new Map<string, number>();
  for (const p of paths) {
    if (!p || !p.startsWith('/')) continue;
    const dir = p.slice(0, p.lastIndexOf('/')) || '/';
    counts.set(dir, (counts.get(dir) || 0) + 1);
  }
  let best = fallback;
  let max = 0;
  counts.forEach((n, dir) => {
    if (n > max) {
      best = dir;
      max = n;
    }
  });
  return best;
}

export const folderOf = (p: string | undefined, fallback: string) =>
  p && p.startsWith('/') && p.lastIndexOf('/') > 0 ? p.slice(0, p.lastIndexOf('/')) : fallback;

export const isVideo = (p = '') => /\.(mp4|webm|mov|m4v)$/i.test(p);
export const isImage = (p = '') => /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(p);

/** Pull a Vimeo/YouTube id out of a pasted link (or return the text if it already is an id). */
export function parseVideoLink(text: string): { provider: 'vimeo' | 'youtube'; id: string } | null {
  const t = text.trim();
  const vimeo = t.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return { provider: 'vimeo', id: vimeo[1] };
  const yt = t.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if (yt) return { provider: 'youtube', id: yt[1] };
  return null;
}

export function embedHtmlFor(provider: 'vimeo' | 'youtube', id: string, title: string, vertical = false) {
  const [w, h] = vertical ? [1080, 1920] : [1920, 1080];
  const src =
    provider === 'vimeo'
      ? `https://player.vimeo.com/video/${id}?title=0&amp;byline=0&amp;portrait=0&amp;badge=0&amp;autopause=0`
      : `https://www.youtube.com/embed/${id}?rel=0`;
  return `<iframe src="${src}" width="${w}" height="${h}" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" referrerpolicy="strict-origin-when-cross-origin" title="${title.replace(/"/g, '&quot;')}"></iframe>`;
}
