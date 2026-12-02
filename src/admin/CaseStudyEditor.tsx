import React from 'react';
import type { CaseBlock, CaseMedia, CaseStudy, Copy } from '../data/caseStudies';
import {
  AddButton,
  BilingualField,
  Button,
  ColorField,
  Grid,
  ItemControls,
  MediaField,
  Notice,
  move,
  ParagraphsField,
  PasteVideoLink,
  Section,
  SelectField,
  TextField,
  useDropUpload,
} from './ui';

const RATIOS = [
  { value: '', label: '— automático —' },
  { value: '16 / 9', label: '16 / 9 (horizontal)' },
  { value: '9 / 16', label: '9 / 16 (vertical)' },
  { value: '1 / 1', label: '1 / 1 (quadrado)' },
  { value: '4 / 5', label: '4 / 5' },
  { value: '4 / 3', label: '4 / 3' },
  { value: '21 / 9', label: '21 / 9' },
];

const GALLERY_LAYOUTS = [
  { value: 'stack', label: 'Empilhado (uma embaixo da outra)' },
  { value: 'padded', label: 'Empilhado com margem' },
  { value: 'grid2', label: 'Grade de 2 colunas' },
  { value: 'grid3', label: 'Grade de 3 colunas' },
  { value: 'grid4', label: 'Grade de 4 colunas' },
  { value: 'flush2', label: '2 colunas coladas' },
  { value: 'flush3', label: '3 colunas coladas (carrossel)' },
  { value: 'compare', label: 'Comparação (antes/depois)' },
];

const BLOCK_LABELS: Record<CaseBlock['kind'], string> = {
  media: 'Mídia única',
  statement: 'Frase de destaque',
  heading: 'Título de seção',
  stats: 'Resultados (números)',
  lines: 'Linhas editoriais (filtro + carrossel curvo)',
  stories: 'Stories em rolagem',
  icons: 'Ícones (grade)',
  chapter: 'Capítulo (faixa escura)',
  gallery: 'Galeria',
  emails: 'Sequência de e-mails',
};

/** Remove empty optional keys so the JSON stays tidy. */
function clean<T extends object>(obj: T): T {
  const out = { ...obj } as Record<string, unknown>;
  for (const k of Object.keys(out)) if (out[k] === '' || out[k] === undefined) delete out[k];
  return out as T;
}

export const emptyCopy = (): Copy => ({ pt: '', en: '' });
export const emptyMedia = (src = ''): CaseMedia => ({ type: /\.(mp4|webm|mov)$/i.test(src) ? 'video' : 'image', src, alt: emptyCopy() });

export const newCaseStudy = (heroSrc = ''): CaseStudy => ({
  hero: emptyMedia(heroSrc),
  headline: emptyCopy(),
  insight: { pt: [], en: [] },
  idea: { pt: [], en: [] },
  blocks: [],
});

/* ───────────────────────────── media ───────────────────────────── */

export const CaseMediaEditor: React.FC<{ value: CaseMedia; onChange: (m: CaseMedia) => void; dir: string; label?: string }> = ({
  value,
  onChange,
  dir,
  label = 'Arquivo',
}) => {
  const setType = (type: CaseMedia['type']) => {
    if (type === value.type) return;
    if (type === 'embed') onChange({ type: 'embed', provider: 'vimeo', id: '', title: '', ratio: '16 / 9', bg: value.bg });
    else if (value.type === 'embed') onChange(clean({ type, src: '', alt: emptyCopy(), bg: value.bg }));
    else onChange({ ...value, type } as CaseMedia);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1 rounded-lg bg-neutral-100 p-1 text-[12px] font-medium sm:w-fit">
        {(['image', 'video', 'embed'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={`rounded-md px-3 py-1 ${value.type === t ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-800'}`}
          >
            {t === 'image' ? 'Imagem' : t === 'video' ? 'Vídeo (arquivo)' : 'Vimeo / YouTube'}
          </button>
        ))}
      </div>

      {value.type === 'embed' ? (
        <>
          <PasteVideoLink current={value.id ? `${value.provider} ${value.id}` : undefined} onParsed={(v) => onChange({ ...value, ...v })} />
          <Grid cols={3}>
            <SelectField
              label="Plataforma"
              value={value.provider}
              onChange={(v) => onChange({ ...value, provider: v as 'vimeo' | 'youtube' })}
              options={[
                { value: 'vimeo', label: 'Vimeo' },
                { value: 'youtube', label: 'YouTube' },
              ]}
            />
            <TextField label="ID do vídeo" mono value={value.id} onChange={(id) => onChange({ ...value, id: id.trim() })} />
            <SelectField label="Proporção" value={value.ratio} onChange={(ratio) => onChange({ ...value, ratio })} options={RATIOS.slice(1)} />
          </Grid>
          <TextField label="Título (acessibilidade)" value={value.title} onChange={(title) => onChange({ ...value, title })} />
        </>
      ) : (
        <>
          <MediaField
            label={label}
            dir={dir}
            value={value.src}
            onChange={(src) => onChange({ ...value, src, type: /\.(mp4|webm|mov)$/i.test(src) ? 'video' : /\.\w+$/.test(src) ? 'image' : value.type })}
          />
          <BilingualField
            label="Texto alternativo"
            pt={value.alt.pt}
            en={value.alt.en}
            onPt={(pt) => onChange({ ...value, alt: { ...value.alt, pt } })}
            onEn={(en) => onChange({ ...value, alt: { ...value.alt, en } })}
          />
          <SelectField label="Proporção (opcional)" value={value.ratio} onChange={(ratio) => onChange(clean({ ...value, ratio }))} options={RATIOS} />
        </>
      )}
      <details className="text-[12px] text-neutral-500">
        <summary className="cursor-pointer select-none">Cor de fundo enquanto carrega</summary>
        <div className="mt-2 max-w-xs">
          <ColorField label="Fundo" value={value.bg ?? ''} onChange={(bg) => onChange(clean({ ...value, bg }))} />
        </div>
      </details>
    </div>
  );
};

/** A list of media (gallery items or one email) with add / reorder / drop-to-add. */
const MediaList: React.FC<{ items: CaseMedia[]; onChange: (items: CaseMedia[]) => void; dir: string; noun?: string }> = ({
  items,
  onChange,
  dir,
  noun = 'imagem',
}) => {
  const { over, busy, handlers } = useDropUpload(dir, (paths) => onChange([...items, ...paths.map(emptyMedia)]));
  return (
    <div {...handlers} className={`space-y-3 rounded-xl ${over ? 'ring-2 ring-sky-500 ring-offset-2' : ''}`}>
      {items.map((m, i) => (
        <div key={i} className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-neutral-500">
              {noun} {String(i + 1).padStart(2, '0')}
            </span>
            <ItemControls
              index={i}
              count={items.length}
              onMove={(to) => onChange(move(items, i, to))}
              onRemove={() => onChange(items.filter((_, j) => j !== i))}
              removeLabel={`${noun} ${i + 1}`}
            />
          </div>
          <CaseMediaEditor value={m} dir={dir} onChange={(next) => onChange(items.map((x, j) => (j === i ? next : x)))} />
        </div>
      ))}
      <AddButton onClick={() => onChange([...items, emptyMedia()])}>
        {busy ? 'Enviando…' : `Adicionar ${noun} (ou arraste vários arquivos aqui)`}
      </AddButton>
    </div>
  );
};

/* ───────────────────────────── blocks ───────────────────────────── */

const newBlock = (kind: CaseBlock['kind']): CaseBlock => {
  switch (kind) {
    case 'media':
      return { kind, media: emptyMedia() };
    case 'statement':
      return { kind, text: emptyCopy() };
    case 'heading':
      return { kind, eyebrow: emptyCopy(), title: emptyCopy(), text: emptyCopy() };
    case 'lines':
      return { kind, tabs: [{ label: emptyCopy(), text: emptyCopy(), items: [] }] };
    case 'stories':
      return { kind, items: [] };
    case 'icons':
      return { kind, items: [], bg: '#001f66' };
    case 'stats':
      return { kind, eyebrow: emptyCopy(), items: [{ value: '', label: emptyCopy() }] };
    case 'chapter':
      return { kind, eyebrow: emptyCopy(), title: emptyCopy(), text: emptyCopy(), gradient: ['#ffffff', '#888888'] };
    case 'gallery':
      return { kind, layout: 'grid2', items: [] };
    case 'emails':
      return { kind, emails: [[]] };
  }
};

const BlockEditor: React.FC<{ block: CaseBlock; onChange: (b: CaseBlock) => void; dir: string }> = ({ block, onChange, dir }) => {
  switch (block.kind) {
    case 'media':
      return <CaseMediaEditor value={block.media} dir={dir} onChange={(media) => onChange({ ...block, media })} />;
    case 'statement':
      return (
        <>
          <BilingualField
            label="Texto"
            multiline={3}
            pt={block.text.pt}
            en={block.text.en}
            onPt={(pt) => onChange({ ...block, text: { ...block.text, pt } })}
            onEn={(en) => onChange({ ...block, text: { ...block.text, en } })}
          />
          <Grid>
            <SelectField
              label="Alinhamento"
              value={block.align ?? ''}
              onChange={(align) => onChange(clean({ ...block, align: align as 'left' | 'center' }))}
              options={[
                { value: '', label: 'Padrão' },
                { value: 'left', label: 'Esquerda' },
                { value: 'center', label: 'Centro' },
              ]}
            />
            <SelectField
              label="Espaçamento"
              value={block.spacing ?? ''}
              onChange={(spacing) => onChange(clean({ ...block, spacing: spacing as 'spacious' }))}
              options={[
                { value: '', label: 'Padrão' },
                { value: 'spacious', label: 'Amplo' },
              ]}
            />
          </Grid>
        </>
      );
    case 'heading': {
      const eyebrow = block.eyebrow ?? emptyCopy();
      const text = block.text ?? emptyCopy();
      return (
        <>
          <BilingualField
            label="Sobretítulo (ex.: [AWARENESS])"
            pt={eyebrow.pt}
            en={eyebrow.en}
            onPt={(pt) => onChange({ ...block, eyebrow: { ...eyebrow, pt } })}
            onEn={(en) => onChange({ ...block, eyebrow: { ...eyebrow, en } })}
          />
          <BilingualField
            label="Título"
            pt={block.title.pt}
            en={block.title.en}
            onPt={(pt) => onChange({ ...block, title: { ...block.title, pt } })}
            onEn={(en) => onChange({ ...block, title: { ...block.title, en } })}
          />
          <BilingualField
            label="Texto curto"
            multiline={3}
            pt={text.pt}
            en={text.en}
            onPt={(pt) => onChange({ ...block, text: { ...text, pt } })}
            onEn={(en) => onChange({ ...block, text: { ...text, en } })}
          />
          <div className="flex flex-wrap gap-5 text-[13px] text-neutral-600">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={block.size === 'lg'} onChange={(e) => onChange(clean({ ...block, size: e.target.checked ? 'lg' : undefined }))} />
              Título maior
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={block.textSize === 'lg'} onChange={(e) => onChange(clean({ ...block, textSize: e.target.checked ? 'lg' : undefined }))} />
              Texto maior
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={block.divider !== false} onChange={(e) => onChange(clean({ ...block, divider: e.target.checked ? undefined : false }))} />
              Linha divisória
            </label>
          </div>
        </>
      );
    }
    case 'icons':
      return (
        <div className="space-y-3">
          <div className="max-w-xs">
            <ColorField label="Cor do fundo dos quadros" value={block.bg ?? ''} onChange={(bg) => onChange(clean({ ...block, bg }))} />
          </div>
          {block.items.map((icon, i) => (
            <div key={i} className="rounded-lg bg-neutral-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] text-neutral-500">Ícone {i + 1}</span>
                <ItemControls
                  index={i}
                  count={block.items.length}
                  onMove={(to) => onChange({ ...block, items: move(block.items, i, to) })}
                  onRemove={() => onChange({ ...block, items: block.items.filter((_, j) => j !== i) })}
                  removeLabel={`o ícone ${i + 1}`}
                />
              </div>
              <MediaField label="Arquivo (SVG)" dir={dir} accept="image/*" compact value={icon.src} onChange={(src) => onChange({ ...block, items: block.items.map((x, j) => (j === i ? { ...x, src } : x)) })} />
            </div>
          ))}
          <AddButton onClick={() => onChange({ ...block, items: [...block.items, { src: '' }] })}>Adicionar ícone</AddButton>
        </div>
      );
    case 'stories':
      return (
        <>
          <Notice>Stories 9:16. Rolam sozinhos; o do centro fica maior.</Notice>
          <MediaList items={block.items} dir={dir} noun="story" onChange={(items) => onChange({ ...block, items })} />
        </>
      );
    case 'lines': {
      const setTab = (i: number, tab: (typeof block.tabs)[number]) => onChange({ ...block, tabs: block.tabs.map((x, j) => (j === i ? tab : x)) });
      return (
        <div className="space-y-4">
          <Notice>Cada linha vira um botão de filtro. Cada carrossel é uma imagem com N cards quadrados lado a lado.</Notice>
          {block.tabs.map((tab, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-neutral-200 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-neutral-600">Linha {i + 1}</span>
                <ItemControls
                  index={i}
                  count={block.tabs.length}
                  onMove={(to) => onChange({ ...block, tabs: move(block.tabs, i, to) })}
                  onRemove={() => onChange({ ...block, tabs: block.tabs.filter((_, j) => j !== i) })}
                  removeLabel={`a linha ${i + 1}`}
                />
              </div>
              <BilingualField label="Nome" pt={tab.label.pt} en={tab.label.en} onPt={(pt) => setTab(i, { ...tab, label: { ...tab.label, pt } })} onEn={(en) => setTab(i, { ...tab, label: { ...tab.label, en } })} />
              <BilingualField
                label="Texto curto"
                multiline={2}
                pt={tab.text?.pt ?? ''}
                en={tab.text?.en ?? ''}
                onPt={(pt) => setTab(i, { ...tab, text: { ...(tab.text ?? emptyCopy()), pt } })}
                onEn={(en) => setTab(i, { ...tab, text: { ...(tab.text ?? emptyCopy()), en } })}
              />
              {tab.items.map((g, j) => (
                <div key={j} className="rounded-lg bg-neutral-50 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12px] text-neutral-500">Carrossel {j + 1}</span>
                    <ItemControls
                      index={j}
                      count={tab.items.length}
                      onMove={(to) => setTab(i, { ...tab, items: move(tab.items, j, to) })}
                      onRemove={() => setTab(i, { ...tab, items: tab.items.filter((_, k) => k !== j) })}
                      removeLabel={`o carrossel ${j + 1}`}
                    />
                  </div>
                  <MediaField label="Imagem do carrossel" dir={dir} accept="image/*" compact value={g.src} onChange={(src) => setTab(i, { ...tab, items: tab.items.map((x, k) => (k === j ? { ...x, src } : x)) })} />
                  <Grid>
                    <TextField label="Nº de cards" value={String(g.cards)} onChange={(v) => setTab(i, { ...tab, items: tab.items.map((x, k) => (k === j ? { ...x, cards: Math.max(1, parseInt(v) || 1) } : x)) })} />
                    <BilingualField label="Legenda (curso)" pt={g.label.pt} en={g.label.en} onPt={(pt) => setTab(i, { ...tab, items: tab.items.map((x, k) => (k === j ? { ...x, label: { ...x.label, pt } } : x)) })} onEn={(en) => setTab(i, { ...tab, items: tab.items.map((x, k) => (k === j ? { ...x, label: { ...x.label, en } } : x)) })} />
                  </Grid>
                </div>
              ))}
              <AddButton onClick={() => setTab(i, { ...tab, items: [...tab.items, { src: '', cards: 3, label: emptyCopy() }] })}>Adicionar carrossel</AddButton>
            </div>
          ))}
          <AddButton onClick={() => onChange({ ...block, tabs: [...block.tabs, { label: emptyCopy(), text: emptyCopy(), items: [] }] })}>Adicionar linha</AddButton>
        </div>
      );
    }
    case 'stats': {
      const eyebrow = block.eyebrow ?? emptyCopy();
      return (
        <>
          <BilingualField
            label="Sobretítulo (ex.: [RESULTADOS])"
            pt={eyebrow.pt}
            en={eyebrow.en}
            onPt={(pt) => onChange({ ...block, eyebrow: { ...eyebrow, pt } })}
            onEn={(en) => onChange({ ...block, eyebrow: { ...eyebrow, en } })}
          />
          {block.items.map((item, i) => (
            <div key={i} className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-neutral-500">Número {i + 1}</span>
                <ItemControls
                  index={i}
                  count={block.items.length}
                  onMove={(to) => onChange({ ...block, items: move(block.items, i, to) })}
                  onRemove={() => onChange({ ...block, items: block.items.filter((_, j) => j !== i) })}
                  removeLabel={`o número ${i + 1}`}
                />
              </div>
              <TextField
                label="Valor (ex.: 100%)"
                value={item.value}
                onChange={(value) => onChange({ ...block, items: block.items.map((x, j) => (j === i ? { ...x, value } : x)) })}
              />
              <BilingualField
                label="Legenda"
                pt={item.label.pt}
                en={item.label.en}
                onPt={(pt) => onChange({ ...block, items: block.items.map((x, j) => (j === i ? { ...x, label: { ...x.label, pt } } : x)) })}
                onEn={(en) => onChange({ ...block, items: block.items.map((x, j) => (j === i ? { ...x, label: { ...x.label, en } } : x)) })}
              />
            </div>
          ))}
          <AddButton onClick={() => onChange({ ...block, items: [...block.items, { value: '', label: emptyCopy() }] })}>Adicionar número</AddButton>
        </>
      );
    }
    case 'chapter':
      return (
        <>
          <BilingualField
            label="Sobretítulo"
            pt={block.eyebrow.pt}
            en={block.eyebrow.en}
            onPt={(pt) => onChange({ ...block, eyebrow: { ...block.eyebrow, pt } })}
            onEn={(en) => onChange({ ...block, eyebrow: { ...block.eyebrow, en } })}
          />
          <BilingualField
            label="Título"
            pt={block.title.pt}
            en={block.title.en}
            onPt={(pt) => onChange({ ...block, title: { ...block.title, pt } })}
            onEn={(en) => onChange({ ...block, title: { ...block.title, en } })}
          />
          <BilingualField
            label="Texto"
            multiline={3}
            pt={block.text.pt}
            en={block.text.en}
            onPt={(pt) => onChange({ ...block, text: { ...block.text, pt } })}
            onEn={(en) => onChange({ ...block, text: { ...block.text, en } })}
          />
          <MediaField
            label="Logo (SVG/PNG — substitui o losango e o título desenhados em código)"
            dir={dir}
            accept="image/*"
            compact
            value={block.logo}
            onChange={(logo) => onChange(clean({ ...block, logo }))}
          />
          <Grid>
            <ColorField label="Gradiente · início" value={block.gradient[0]} onChange={(c) => onChange({ ...block, gradient: [c, block.gradient[1]] })} />
            <ColorField label="Gradiente · fim" value={block.gradient[1]} onChange={(c) => onChange({ ...block, gradient: [block.gradient[0], c] })} />
          </Grid>
          <div className="max-w-xs">
            <ColorField label="Cor da faixa (opcional)" value={block.bg ?? ''} onChange={(bg) => onChange(clean({ ...block, bg }))} />
          </div>
          <label className="flex items-center gap-2 text-[13px] text-neutral-600">
            <input type="checkbox" checked={Boolean(block.plain)} onChange={(e) => onChange(clean({ ...block, plain: e.target.checked || undefined }))} />
            Sem o losango (só texto)
          </label>
        </>
      );
    case 'gallery':
      return (
        <>
          <Grid>
            <SelectField
              label="Layout"
              value={block.layout}
              onChange={(layout) => onChange({ ...block, layout: layout as typeof block.layout })}
              options={GALLERY_LAYOUTS}
            />
            <SelectField
              label="Largura"
              value={block.narrow ? 'narrow' : ''}
              onChange={(v) => onChange(clean({ ...block, narrow: v === 'narrow' ? true : undefined }))}
              options={[
                { value: '', label: 'Normal' },
                { value: 'narrow', label: 'Estreita (bom para stories verticais)' },
              ]}
            />
          </Grid>
          <label className="flex items-center gap-2 text-[13px] text-neutral-600">
            <input type="checkbox" checked={Boolean(block.rounded)} onChange={(e) => onChange(clean({ ...block, rounded: e.target.checked || undefined }))} />
            Cantos arredondados
          </label>
          <MediaList items={block.items} dir={dir} onChange={(items) => onChange({ ...block, items })} />
        </>
      );
    case 'emails':
      return (
        <div className="space-y-4">
          <SelectField
            label="Formato dos e-mails"
            value={block.wide ? 'wide' : ''}
            onChange={(v) => onChange(clean({ ...block, wide: v === 'wide' ? true : undefined }))}
            options={[
              { value: '', label: 'Estreitos (600px) — vários lado a lado' },
              { value: 'wide', label: 'Largos (desktop) — dois por linha, em painel' },
            ]}
          />
          {block.emails.map((email, i) => (
            <div key={i} className="rounded-xl border border-neutral-200 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-neutral-600">E-mail {i + 1} · partes de cima para baixo</span>
                <ItemControls
                  index={i}
                  count={block.emails.length}
                  onMove={(to) => onChange({ ...block, emails: move(block.emails, i, to) })}
                  onRemove={() => onChange({ ...block, emails: block.emails.filter((_, j) => j !== i) })}
                  removeLabel={`o e-mail ${i + 1}`}
                />
              </div>
              <MediaList
                items={email}
                dir={dir}
                noun="parte"
                onChange={(items) => onChange({ ...block, emails: block.emails.map((e, j) => (j === i ? items : e)) })}
              />
            </div>
          ))}
          <AddButton onClick={() => onChange({ ...block, emails: [...block.emails, []] })}>Adicionar e-mail</AddButton>
        </div>
      );
  }
};

/* ───────────────────────────── case study ───────────────────────────── */

export const CaseStudyEditor: React.FC<{ value: CaseStudy; onChange: (cs: CaseStudy) => void; dir: string; onRemove: () => void }> = ({
  value,
  onChange,
  dir,
  onRemove,
}) => {
  const set = <K extends keyof CaseStudy>(key: K, v: CaseStudy[K]) => onChange({ ...value, [key]: v });
  const setBlock = (i: number, b: CaseBlock) => set('blocks', value.blocks.map((x, j) => (j === i ? b : x)));

  return (
    <>
      <Section
        title="Case study · abertura"
        hint="Mídia principal, título e as colunas INSIGHT / IDEIA."
        actions={
          <Button
            variant="danger"
            small
            onClick={() => {
              if (confirm('Remover o case study deste projeto? A página volta a mostrar a galeria simples.')) onRemove();
            }}
          >
            Remover case study
          </Button>
        }
      >
        <CaseMediaEditor label="Mídia principal (hero)" value={value.hero} dir={dir} onChange={(hero) => set('hero', hero)} />
        <BilingualField
          label="Título"
          multiline={2}
          pt={value.headline.pt}
          en={value.headline.en}
          onPt={(pt) => set('headline', { ...value.headline, pt })}
          onEn={(en) => set('headline', { ...value.headline, en })}
        />
        <label className="flex items-center gap-2 text-[13px] text-neutral-600">
          <input
            type="checkbox"
            checked={Boolean(value.intro)}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? { ...value, intro: value.intro ?? { pt: [], en: [] } }
                  : (({ intro: _drop, ...rest }) => rest)(value)
              )
            }
          />
          Usar texto de abertura (em vez de Insight / Ideia) — para projetos de branding
        </label>
        {value.intro ? (
          <Grid>
            <ParagraphsField label="Abertura · PT" value={value.intro.pt} onChange={(pt) => set('intro', { ...value.intro!, pt })} />
            <ParagraphsField label="Abertura · EN" value={value.intro.en} onChange={(en) => set('intro', { ...value.intro!, en })} />
          </Grid>
        ) : (
          <Grid>
            <ParagraphsField label="Insight · PT" value={value.insight.pt} onChange={(pt) => set('insight', { ...value.insight, pt })} />
            <ParagraphsField label="Insight · EN" value={value.insight.en} onChange={(en) => set('insight', { ...value.insight, en })} />
            <ParagraphsField label="Ideia · PT" value={value.idea.pt} onChange={(pt) => set('idea', { ...value.idea, pt })} />
            <ParagraphsField label="Ideia · EN" value={value.idea.en} onChange={(en) => set('idea', { ...value.idea, en })} />
          </Grid>
        )}
      </Section>

      <Section title="Case study · blocos" hint="Conteúdo que vem depois da abertura, na ordem em que aparece na página.">
        {value.blocks.map((block, i) => (
          <div key={i} className="rounded-xl border border-neutral-200 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-semibold text-neutral-800">
                <span className="mr-2 text-neutral-400">{String(i + 1).padStart(2, '0')}</span>
                {BLOCK_LABELS[block.kind]}
              </span>
              <ItemControls
                index={i}
                count={value.blocks.length}
                onMove={(to) => set('blocks', move(value.blocks, i, to))}
                onRemove={() => set('blocks', value.blocks.filter((_, j) => j !== i))}
                removeLabel={`o bloco ${i + 1}`}
              />
            </div>
            <div className="space-y-3">
              <BlockEditor block={block} dir={dir} onChange={(b) => setBlock(i, b)} />
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-2 rounded-xl border border-dashed border-neutral-300 p-3">
          <span className="mr-1 self-center text-[12px] font-medium text-neutral-500">Adicionar bloco:</span>
          {(Object.keys(BLOCK_LABELS) as CaseBlock['kind'][]).map((k) => (
            <Button key={k} small onClick={() => set('blocks', [...value.blocks, newBlock(k)])}>
              {BLOCK_LABELS[k]}
            </Button>
          ))}
        </div>
      </Section>
    </>
  );
};
