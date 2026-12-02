import React from 'react';
import type { MotionItem, MotionReel } from '../data/motion';
import type { Project } from '../types';
import type { MotionFile } from './api';
import { slugify } from './api';
import {
  AddButton,
  Button,
  Grid,
  ItemControls,
  MediaField,
  move,
  PasteVideoLink,
  Section,
  SelectField,
  TextField,
  Thumb,
  useDropUpload,
} from './ui';

const RATIOS = [
  { value: '16 / 9', label: '16 / 9 (horizontal)' },
  { value: '9 / 16', label: '9 / 16 (vertical)' },
  { value: '1 / 1', label: '1 / 1 (quadrado)' },
  { value: '4 / 5', label: '4 / 5' },
];

const KINDS = [
  { value: 'motion', label: 'Motion design' },
  { value: 'ai', label: 'IA' },
  { value: 'film', label: 'Filme (Vimeo/YouTube)' },
];

function tidy<T extends object>(obj: T): T {
  const out = { ...obj } as Record<string, unknown>;
  for (const k of Object.keys(out)) if (out[k] === '' || out[k] === undefined) delete out[k];
  return out as T;
}

export const MotionEditor: React.FC<{ value: MotionFile; onChange: (m: MotionFile) => void; projects: Project[] }> = ({ value, onChange, projects }) => {
  const { reel, items } = value;
  const setReel = (patch: Partial<MotionReel>) => onChange({ ...value, reel: { ...reel, ...patch } });
  const setItems = (next: MotionItem[]) => onChange({ ...value, items: next });
  const setAt = (i: number, next: MotionItem) => setItems(items.map((x, j) => (j === i ? tidy(next) : x)));

  const newItem = (src = ''): MotionItem => {
    const base = slugify(src.split('/').pop()?.replace(/\.\w+$/, '') || 'novo-clipe') || 'novo-clipe';
    let id = base;
    for (let n = 2; items.some((m) => m.id === id); n++) id = `${base}-${n}`;
    return { id, title: src ? src.split('/').pop()!.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ') : '', year: String(new Date().getFullYear()), kind: 'motion', ratio: '16 / 9', ...(src ? { src } : {}) };
  };
  const { over, busy, handlers } = useDropUpload('/motion', (paths) => setItems([...items, ...paths.map(newItem)]));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Motion</h1>

      <Section title="Reel" hint="Preencha UMA das opções (Vimeo, YouTube ou arquivo). Vazio = moldura “em breve”.">
        <Grid>
          <TextField label="Título" value={reel.title} onChange={(title) => setReel({ title })} />
          <TextField label="Ano" value={reel.year} onChange={(year) => setReel({ year })} />
        </Grid>
        <PasteVideoLink
          current={reel.vimeoId ? `vimeo ${reel.vimeoId}` : reel.youtubeId ? `youtube ${reel.youtubeId}` : undefined}
          onParsed={(v) => setReel(v.provider === 'vimeo' ? { vimeoId: v.id, youtubeId: '', src: '' } : { youtubeId: v.id, vimeoId: '', src: '' })}
        />
        <Grid>
          <TextField label="Vimeo ID" mono value={reel.vimeoId} onChange={(vimeoId) => setReel({ vimeoId })} />
          <TextField label="YouTube ID" mono value={reel.youtubeId} onChange={(youtubeId) => setReel({ youtubeId })} />
        </Grid>
        <Grid>
          <MediaField label="Arquivo de vídeo" dir="/motion" accept="video/*" value={reel.src} onChange={(src) => setReel({ src })} compact />
          <MediaField label="Poster (opcional)" dir="/motion" accept="image/*" value={reel.poster} onChange={(poster) => setReel(tidy({ ...reel, poster }))} compact />
        </Grid>
      </Section>

      <Section title="Clipes" hint="Grade da página Motion, na ordem em que aparecem. Arraste vários vídeos para cá para criar clipes de uma vez.">
        <div {...handlers} className={`space-y-3 rounded-xl ${over ? 'ring-2 ring-sky-500 ring-offset-2' : ''}`}>
          {items.map((m, i) => (
            <details key={m.id + i} className="group rounded-xl border border-neutral-200 bg-neutral-50/60">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
                <Thumb src={m.src || m.poster} className="h-12 w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-neutral-900">{m.title || 'Sem título'}</div>
                  <div className="truncate text-[11px] text-neutral-500">
                    {KINDS.find((k) => k.value === m.kind)?.label} · {m.ratio} · {m.year}
                  </div>
                </div>
                <div onClick={(e) => e.preventDefault()}>
                  <ItemControls
                    index={i}
                    count={items.length}
                    onMove={(to) => setItems(move(items, i, to))}
                    onRemove={() => setItems(items.filter((_, j) => j !== i))}
                    removeLabel={`o clipe “${m.title}”`}
                  />
                </div>
              </summary>
              <div className="space-y-3 border-t border-neutral-200 p-4">
                <Grid>
                  <TextField label="Título · PT" value={m.title} onChange={(title) => setAt(i, { ...m, title })} />
                  <TextField label="Título · EN" value={m.titleEn} onChange={(titleEn) => setAt(i, { ...m, titleEn })} />
                  <TextField label="Subtítulo · PT" value={m.subtitle} onChange={(subtitle) => setAt(i, { ...m, subtitle })} />
                  <TextField label="Subtítulo · EN" value={m.subtitleEn} onChange={(subtitleEn) => setAt(i, { ...m, subtitleEn })} />
                </Grid>
                <Grid cols={4}>
                  <TextField label="Ano" value={m.year} onChange={(year) => setAt(i, { ...m, year })} />
                  <SelectField label="Tipo" value={m.kind} onChange={(kind) => setAt(i, { ...m, kind: kind as MotionItem['kind'] })} options={KINDS} />
                  <SelectField label="Proporção" value={m.ratio} onChange={(ratio) => setAt(i, { ...m, ratio })} options={RATIOS} />
                  <SelectField
                    label="Link para projeto"
                    value={m.projectId}
                    onChange={(projectId) => setAt(i, { ...m, projectId })}
                    options={[{ value: '', label: '— nenhum —' }, ...projects.map((p) => ({ value: p.id, label: p.title }))]}
                  />
                </Grid>
                {m.kind === 'film' ? (
                  <>
                    <PasteVideoLink current={m.embed ? `${m.embed.provider} ${m.embed.id}` : undefined} onParsed={(embed) => setAt(i, { ...m, embed })} />
                    <MediaField label="Prévia (imagem ou gif)" dir="/motion" value={m.poster} onChange={(poster) => setAt(i, { ...m, poster })} compact />
                    <div className="space-y-2">
                      <span className="block text-[12px] font-medium text-neutral-600">Outras versões do mesmo filme</span>
                      {(m.moreEmbeds ?? []).map((e, k) => (
                        <div key={k} className="flex items-center gap-2 text-[12px]">
                          <span className="font-mono text-neutral-600">
                            {String(k + 2).padStart(2, '0')} · {e.provider} {e.id}
                          </span>
                          <Button
                            small
                            variant="danger"
                            onClick={() => {
                              const more = (m.moreEmbeds ?? []).filter((_, j) => j !== k);
                              setAt(i, { ...m, moreEmbeds: more.length ? more : undefined });
                            }}
                          >
                            remover
                          </Button>
                        </div>
                      ))}
                      <PasteVideoLink onParsed={(v) => setAt(i, { ...m, moreEmbeds: [...(m.moreEmbeds ?? []), v] })} />
                    </div>
                  </>
                ) : (
                  <MediaField label="Clipe (mp4, webm ou gif)" dir="/motion" value={m.src} onChange={(src) => setAt(i, { ...m, src })} />
                )}
                <TextField label="ID" mono value={m.id} onChange={(id) => setAt(i, { ...m, id: slugify(id) || id })} />
              </div>
            </details>
          ))}
          <AddButton onClick={() => setItems([...items, newItem()])}>{busy ? 'Enviando…' : 'Adicionar clipe (ou arraste vídeos aqui)'}</AddButton>
        </div>
      </Section>
    </div>
  );
};
