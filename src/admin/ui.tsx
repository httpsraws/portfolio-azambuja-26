import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Folder,
  FolderOpen,
  Film,
  ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { deleteFile, FileEntry, folderOf, isImage, isVideo, listFiles, parseVideoLink, uploadFile } from './api';

/* ───────────────────────────── layout ───────────────────────────── */

export const Section: React.FC<{ title: string; hint?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  hint,
  actions,
  children,
}) => (
  <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-[15px] font-semibold text-neutral-900">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] text-neutral-500">{hint}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
    <div className="space-y-4">{children}</div>
  </section>
);

export const Grid: React.FC<{ cols?: 2 | 3 | 4; children: React.ReactNode }> = ({ cols = 2, children }) => (
  <div className={`grid gap-3 ${cols === 4 ? 'sm:grid-cols-4' : cols === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>{children}</div>
);

export const Notice: React.FC<{ tone?: 'info' | 'warn'; children: React.ReactNode }> = ({ tone = 'info', children }) => (
  <div
    className={`rounded-xl px-4 py-3 text-[13px] leading-relaxed ${
      tone === 'warn' ? 'border border-amber-200 bg-amber-50 text-amber-900' : 'border border-sky-200 bg-sky-50 text-sky-900'
    }`}
  >
    {children}
  </div>
);

/* ───────────────────────────── buttons ───────────────────────────── */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'outline'; small?: boolean };

export const Button: React.FC<BtnProps> = ({ variant = 'outline', small, className = '', ...rest }) => {
  const styles = {
    primary: 'bg-neutral-900 text-white hover:bg-neutral-700 disabled:bg-neutral-300',
    outline: 'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 disabled:opacity-40',
    ghost: 'text-neutral-600 hover:bg-neutral-100 disabled:opacity-30',
    danger: 'text-red-600 hover:bg-red-50 disabled:opacity-30',
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed ${
        small ? 'h-7 px-2 text-xs' : 'h-9 px-3 text-[13px]'
      } ${styles} ${className}`}
      {...rest}
    />
  );
};

/* ───────────────────────────── inputs ───────────────────────────── */

const inputCls =
  'w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10';

export const Label: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="block">
    <span className="mb-1 block text-[12px] font-medium text-neutral-600">
      {label}
      {hint && <span className="ml-1.5 font-normal text-neutral-400">{hint}</span>}
    </span>
    {children}
  </label>
);

export const TextField: React.FC<{
  label: string;
  hint?: string;
  value: string | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean | number;
  mono?: boolean;
}> = ({ label, hint, value, onChange, placeholder, multiline, mono }) => (
  <Label label={label} hint={hint}>
    {multiline ? (
      <textarea
        className={`${inputCls} resize-y leading-relaxed ${mono ? 'font-mono text-[12px]' : ''}`}
        rows={typeof multiline === 'number' ? multiline : 4}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    ) : (
      <input
        className={`${inputCls} ${mono ? 'font-mono text-[12px]' : ''}`}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    )}
  </Label>
);

/** A PT field and its EN twin side by side. */
export const BilingualField: React.FC<{
  label: string;
  pt: string | undefined;
  en: string | undefined;
  onPt: (v: string) => void;
  onEn: (v: string) => void;
  multiline?: boolean | number;
}> = ({ label, pt, en, onPt, onEn, multiline }) => (
  <Grid>
    <TextField label={`${label} · PT`} value={pt} onChange={onPt} multiline={multiline} />
    <TextField label={`${label} · EN`} value={en} onChange={onEn} multiline={multiline} />
  </Grid>
);

export const SelectField: React.FC<{
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}> = ({ label, value, onChange, options }) => (
  <Label label={label}>
    <select className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </Label>
);

export const ColorField: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({ label, value, onChange }) => (
  <Label label={label}>
    <div className="flex gap-2">
      <input
        type="color"
        className="h-[38px] w-12 shrink-0 cursor-pointer rounded-lg border border-neutral-300 bg-white p-1"
        value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'}
        onChange={(e) => onChange(e.target.value)}
      />
      <input className={`${inputCls} font-mono`} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  </Label>
);

/** Comma-separated list ↔ string[] (keeps the raw text while typing). */
export const TagsField: React.FC<{ label: string; value: string[]; onChange: (v: string[]) => void }> = ({ label, value, onChange }) => {
  const [text, setText] = useState(value.join(', '));
  const last = useRef(value);
  useEffect(() => {
    if (last.current !== value && value.join(', ') !== splitTags(text).join(', ')) setText(value.join(', '));
    last.current = value;
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <TextField
      label={label}
      hint="separadas por vírgula"
      value={text}
      onChange={(t) => {
        setText(t);
        onChange(splitTags(t));
      }}
    />
  );
};
const splitTags = (t: string) => t.split(',').map((s) => s.trim()).filter(Boolean);

/** Paragraph list (string[]) edited as one textarea, paragraphs separated by a blank line. */
export const ParagraphsField: React.FC<{ label: string; value: string[]; onChange: (v: string[]) => void }> = ({ label, value, onChange }) => {
  const [text, setText] = useState(value.join('\n\n'));
  const last = useRef(value);
  useEffect(() => {
    if (last.current !== value && value.join('\n\n') !== splitParas(text).join('\n\n')) setText(value.join('\n\n'));
    last.current = value;
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <TextField
      label={label}
      hint="linha em branco = novo parágrafo"
      multiline={5}
      value={text}
      onChange={(t) => {
        setText(t);
        onChange(splitParas(t));
      }}
    />
  );
};
const splitParas = (t: string) => t.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);

/* ───────────────────────────── lists ───────────────────────────── */

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Up / down / delete controls for an item inside a list. */
export const ItemControls: React.FC<{
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
  removeLabel?: string;
}> = ({ index, count, onMove, onRemove, removeLabel = 'este item' }) => (
  <div className="flex items-center gap-0.5">
    <Button variant="ghost" small title="Mover para cima" disabled={index === 0} onClick={() => onMove(index - 1)}>
      <ArrowUp size={14} />
    </Button>
    <Button variant="ghost" small title="Mover para baixo" disabled={index === count - 1} onClick={() => onMove(index + 1)}>
      <ArrowDown size={14} />
    </Button>
    <Button
      variant="danger"
      small
      title="Remover"
      onClick={() => {
        if (confirm(`Remover ${removeLabel}?`)) onRemove();
      }}
    >
      <Trash2 size={14} />
    </Button>
  </div>
);

export const AddButton: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-neutral-300 py-2.5 text-[13px] font-medium text-neutral-500 hover:border-neutral-500 hover:text-neutral-800"
  >
    <Plus size={14} /> {children}
  </button>
);

/* ───────────────────────────── media ───────────────────────────── */

export const Thumb: React.FC<{ src?: string; className?: string }> = ({ src, className = '' }) => {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  const box = `flex items-center justify-center overflow-hidden rounded-lg bg-neutral-100 ${className}`;
  if (!src || broken) {
    return (
      <div className={`${box} text-neutral-400`}>
        {src && broken ? <span className="px-2 text-center text-[11px] text-red-500">arquivo não encontrado</span> : <ImageIcon size={20} />}
      </div>
    );
  }
  if (isVideo(src)) {
    return (
      <div className={box}>
        <video src={src} muted loop autoPlay playsInline className="h-full w-full object-contain" onError={() => setBroken(true)} />
      </div>
    );
  }
  return (
    <div className={box}>
      <img src={src} alt="" className="h-full w-full object-contain" onError={() => setBroken(true)} />
    </div>
  );
};

/** Drag-and-drop target that uploads the dropped file(s). */
export function useDropUpload(dir: string, onUploaded: (paths: string[]) => void) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const upload = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    try {
      const paths: string[] = [];
      for (const f of files) paths.push(await uploadFile(f, dir));
      onUploaded(paths);
    } catch (err) {
      alert(`Falha no upload: ${err instanceof Error ? err.message : err}`);
    } finally {
      setBusy(false);
    }
  };
  const handlers = {
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes('Files')) return;
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      setOver(false);
      upload(Array.from(e.dataTransfer.files));
    },
  };
  return { over, busy, upload, handlers };
}

/**
 * A path to a file in public/ with a preview, an upload/replace button,
 * a picker for existing files, and drag-and-drop.
 */
export const MediaField: React.FC<{
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  /** Folder new uploads go to when the field is empty. */
  dir: string;
  accept?: string;
  compact?: boolean;
}> = ({ label, value, onChange, dir, accept = 'image/*,video/*', compact }) => {
  const input = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const uploadDir = folderOf(value, dir);
  const { over, busy, upload, handlers } = useDropUpload(uploadDir, (paths) => onChange(paths[0]));

  return (
    <div {...handlers} className={`rounded-xl transition ${over ? 'ring-2 ring-sky-500 ring-offset-2' : ''}`}>
      <span className="mb-1 block text-[12px] font-medium text-neutral-600">{label}</span>
      <div className="flex gap-3">
        <Thumb src={value} className={compact ? 'h-16 w-16 shrink-0' : 'h-24 w-24 shrink-0 sm:h-28 sm:w-28'} />
        <div className="min-w-0 flex-1 space-y-2">
          <input className={`${inputCls} font-mono text-[12px]`} value={value ?? ''} placeholder="/pasta/arquivo.jpg" onChange={(e) => onChange(e.target.value)} />
          <div className="flex flex-wrap items-center gap-2">
            <Button small onClick={() => input.current?.click()} disabled={busy}>
              {busy ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
              {value ? 'Substituir' : 'Enviar arquivo'}
            </Button>
            <Button small variant="ghost" onClick={() => setPicking(true)}>
              <FolderOpen size={13} /> Escolher existente
            </Button>
            <span className="text-[11px] text-neutral-400">ou arraste um arquivo aqui · vai para {uploadDir}</span>
          </div>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          upload(Array.from(e.target.files || []));
          e.target.value = '';
        }}
      />
      {picking && (
        <FilePicker
          startDir={uploadDir}
          onClose={() => setPicking(false)}
          onPick={(p) => {
            onChange(p);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
};

/* ───────────────────────────── file browser ───────────────────────────── */

export const FilePicker: React.FC<{ startDir: string; onPick?: (path: string) => void; onClose: () => void }> = ({ startDir, onPick, onClose }) => {
  const [dir, setDir] = useState(startDir);
  const [entries, setEntries] = useState<FileEntry[] | null>(null);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const refresh = (d = dir) => {
    setEntries(null);
    setError('');
    listFiles(d)
      .then((r) => setEntries(r.entries))
      .catch((e) => setError(String(e.message || e)));
  };
  useEffect(() => refresh(dir), [dir]); // eslint-disable-line react-hooks/exhaustive-deps

  const { over, busy, upload, handlers } = useDropUpload(dir, () => refresh());
  const crumbs = dir.split('/').filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={onClose}>
      <div
        {...handlers}
        className={`flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${over ? 'ring-4 ring-sky-500' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1 text-[13px]">
            <button className="font-medium text-neutral-500 hover:text-neutral-900" onClick={() => setDir('/')}>
              public
            </button>
            {crumbs.map((c, i) => (
              <React.Fragment key={i}>
                <ChevronRight size={13} className="text-neutral-400" />
                <button className="font-medium text-neutral-500 hover:text-neutral-900" onClick={() => setDir('/' + crumbs.slice(0, i + 1).join('/'))}>
                  {c}
                </button>
              </React.Fragment>
            ))}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button small onClick={() => input.current?.click()} disabled={busy}>
              {busy ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Enviar para esta pasta
            </Button>
            <Button small variant="ghost" onClick={onClose}>
              <X size={15} />
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {error && <Notice tone="warn">{error}</Notice>}
          {!entries && !error && <Loader2 className="mx-auto animate-spin text-neutral-400" />}
          {entries && entries.length === 0 && <p className="py-10 text-center text-[13px] text-neutral-400">Pasta vazia — arraste arquivos aqui.</p>}
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {entries?.map((e) =>
              e.dir ? (
                <button
                  key={e.path}
                  onClick={() => setDir(e.path)}
                  className="flex flex-col items-center gap-2 rounded-xl p-3 text-center text-[12px] text-neutral-700 hover:bg-neutral-100"
                >
                  <Folder size={40} className="text-sky-500" fill="currentColor" fillOpacity={0.15} />
                  <span className="line-clamp-2 break-all">{e.name}</span>
                </button>
              ) : (
                <div key={e.path} className="group relative">
                  <button
                    onClick={() => onPick?.(e.path)}
                    disabled={!onPick}
                    className="flex w-full flex-col gap-1.5 rounded-xl p-1.5 text-left hover:bg-neutral-100"
                  >
                    {isImage(e.name) || isVideo(e.name) ? (
                      <Thumb src={e.path} className="aspect-square w-full" />
                    ) : (
                      <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-neutral-100 text-neutral-400">
                        <Film size={20} />
                      </div>
                    )}
                    <span className="line-clamp-2 break-all text-[11px] text-neutral-700">{e.name}</span>
                    <span className="text-[10px] text-neutral-400">{formatSize(e.size)}</span>
                  </button>
                  <button
                    title="Apagar arquivo do disco"
                    className="absolute right-3 top-3 hidden rounded-md bg-white/90 p-1 text-red-600 shadow group-hover:block"
                    onClick={async () => {
                      if (!confirm(`Apagar ${e.name} do disco? Isso não pode ser desfeito (a não ser pelo git).`)) return;
                      await deleteFile(e.path);
                      refresh();
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ),
            )}
          </div>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          upload(Array.from(e.target.files || []));
          e.target.value = '';
        }}
      />
    </div>
  );
};

const formatSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

/** Paste a Vimeo/YouTube link; calls onParsed when it is recognized. */
export const PasteVideoLink: React.FC<{ onParsed: (v: { provider: 'vimeo' | 'youtube'; id: string }) => void; current?: string }> = ({
  onParsed,
  current,
}) => {
  const [text, setText] = useState('');
  const parsed = text ? parseVideoLink(text) : null;
  useEffect(() => {
    if (parsed) {
      onParsed(parsed);
      setText('');
    }
  }, [parsed?.provider, parsed?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Label label="Link do vídeo" hint={current ? `atual: ${current}` : 'cole o link do Vimeo ou YouTube'}>
      <input
        className={`${inputCls} ${text && !parsed ? 'border-red-400' : ''}`}
        value={text}
        placeholder="https://vimeo.com/123456789"
        onChange={(e) => setText(e.target.value)}
      />
    </Label>
  );
};
