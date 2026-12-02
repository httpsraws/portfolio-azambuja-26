import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Project, ProjectCredit, ProjectImageItem } from '../types';
import type { CaseStudy } from '../data/caseStudies';
import { commonFolder, embedHtmlFor, slugify } from './api';
import { CaseStudyEditor, newCaseStudy } from './CaseStudyEditor';
import {
  AddButton,
  BilingualField,
  Button,
  ColorField,
  Grid,
  ItemControls,
  MediaField,
  move,
  Notice,
  PasteVideoLink,
  Section,
  SelectField,
  TagsField,
  TextField,
  useDropUpload,
} from './ui';

/** Projects whose page body is a hand-built component, not data. */
const CUSTOM_PAGES: Record<string, string> = {
  'clash-on-hold': 'ClashOnHoldProjectContent.tsx',
  'the-sandler-clause': 'SandlerClauseProjectContent.tsx',
  'open-up': 'TuborgProjectContent.tsx',
  'volte-a-ser-crianca': 'KellogsProjectContent.tsx',
};

const COMMON_ROLES: [string, string][] = [
  ['Cliente', 'Client'],
  ['Agência', 'Agency'],
  ['Direção Criativa', 'Creative Direction'],
  ['Direção de Arte', 'Art Direction'],
  ['Redação', 'Copywriting'],
  ['Ano', 'Year'],
  ['Categoria', 'Category'],
];

type OptionalKey = {
  [K in keyof Project]-?: undefined extends Project[K] ? K : never;
}[keyof Project];

export const ProjectEditor: React.FC<{
  project: Project;
  onChange: (p: Project) => void;
  caseStudy: CaseStudy | undefined;
  onCaseStudy: (cs: CaseStudy | undefined) => void;
  featured: boolean;
  onFeatured: (on: boolean) => void;
  onDelete: () => void;
  isNew: boolean;
}> = ({ project, onChange, caseStudy, onCaseStudy, featured, onFeatured, onDelete, isNew }) => {
  const set = <K extends keyof Project>(key: K, v: Project[K]) => onChange({ ...project, [key]: v });
  /** Optional fields: an empty value removes the key from the JSON. */
  const setOpt = (key: OptionalKey, v: string) => {
    const next = { ...project } as Record<string, unknown>;
    if (v === '') delete next[key];
    else next[key] = v;
    onChange(next as unknown as Project);
  };

  const images = project.images ?? [];
  const mediaDir = commonFolder(
    [...images.map((i) => i.url), caseStudy && 'src' in caseStudy.hero ? caseStudy.hero.src : undefined],
    `/projects/${project.title.replace(/[^\w\- ]+/g, '').trim() || project.id}`,
  );
  const customPage = CUSTOM_PAGES[project.id];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{project.title || 'Sem título'}</h1>
          <p className="font-mono text-[12px] text-neutral-400">#/{project.id}</p>
        </div>
        <div className="flex gap-2">
          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-[13px] font-medium">
            <input type="checkbox" checked={featured} onChange={(e) => onFeatured(e.target.checked)} />
            Destaque na home
          </label>
          <a href={`/#/${project.id}`} target="_blank" rel="noreferrer">
            <Button>
              <ExternalLink size={14} /> Ver no site
            </Button>
          </a>
        </div>
      </div>

      <Section title="Informações" hint="Título, categoria e textos que aparecem no card e no topo da página.">
        <Grid>
          <TextField label="Título" value={project.title} onChange={(v) => set('title', v)} />
          <TextField
            label="ID (endereço da página)"
            hint={isNew ? 'só letras, números e hífen' : 'mudar quebra links antigos'}
            mono
            value={project.id}
            onChange={(v) => set('id', slugify(v) || v)}
          />
        </Grid>
        <BilingualField
          label="Subtítulo"
          pt={project.subtitle}
          en={project.subtitleEn}
          onPt={(v) => set('subtitle', v)}
          onEn={(v) => setOpt('subtitleEn', v)}
        />
        <BilingualField
          label="Categoria"
          pt={project.category}
          en={project.categoryEn}
          onPt={(v) => set('category', v)}
          onEn={(v) => setOpt('categoryEn', v)}
        />
        <TagsField
          label="Filtros do Index (em inglês; vazio = usa a categoria)"
          value={project.filters ?? []}
          onChange={(v) => {
            const next = { ...project };
            if (v.length) next.filters = v;
            else delete next.filters;
            onChange(next);
          }}
        />
        <Grid cols={3}>
          <TextField label="Ano" value={project.year} onChange={(v) => set('year', v)} />
          <TextField label="Cliente" value={project.client} onChange={(v) => set('client', v)} />
          <TextField label="Agência" value={project.agency} onChange={(v) => setOpt('agency', v)} />
        </Grid>
        <BilingualField label="Escopo" pt={project.scope} en={project.scopeEn} onPt={(v) => setOpt('scope', v)} onEn={(v) => setOpt('scopeEn', v)} />
        <BilingualField
          label="Resumo"
          multiline={2}
          pt={project.summary}
          en={project.summaryEn}
          onPt={(v) => set('summary', v)}
          onEn={(v) => setOpt('summaryEn', v)}
        />
        <BilingualField
          label="Descrição"
          multiline={6}
          pt={project.description}
          en={project.descriptionEn}
          onPt={(v) => set('description', v)}
          onEn={(v) => setOpt('descriptionEn', v)}
        />
        <TagsField label="Tags" value={project.tags} onChange={(v) => set('tags', v)} />
        <TextField label="Link externo (opcional)" value={project.externalUrl} onChange={(v) => setOpt('externalUrl', v)} placeholder="https://" />
        <details className="text-[13px]">
          <summary className="cursor-pointer select-none font-medium text-neutral-500">Campos extras da ficha</summary>
          <div className="mt-3">
            <Grid cols={3}>
              <TextField label="Direção Criativa" value={project.creativeDirection} onChange={(v) => setOpt('creativeDirection', v)} />
              <TextField label="Direção de Arte" value={project.artDirection} onChange={(v) => setOpt('artDirection', v)} />
              <TextField label="Redação" value={project.copywriting} onChange={(v) => setOpt('copywriting', v)} />
              <TextField label="Diretor(a) de Marketing" value={project.marketingDirector} onChange={(v) => setOpt('marketingDirector', v)} />
              <TextField label="Escola" value={project.school} onChange={(v) => setOpt('school', v)} />
              <TextField label="Empresa" value={project.company} onChange={(v) => setOpt('company', v)} />
              <TextField label="Estúdio" value={project.studio} onChange={(v) => setOpt('studio', v)} />
              <TextField label="Inscrição" value={project.entry} onChange={(v) => setOpt('entry', v)} />
            </Grid>
          </div>
        </details>
      </Section>

      <Section title="Capa e cores" hint="Imagem do card na home e cores da página do projeto. GIF, JPG, PNG ou WebP.">
        <MediaField label="Capa" dir="/covers" accept="image/*" value={project.coverImage} onChange={(v) => setOpt('coverImage', v)} />
        <Grid cols={3}>
          <ColorField label="Cor de fundo" value={project.bgColor} onChange={(v) => set('bgColor', v)} />
          <ColorField label="Cor de destaque" value={project.accentColor} onChange={(v) => set('accentColor', v)} />
          <SelectField
            label="Texto sobre o fundo"
            value={project.textColor}
            onChange={(v) => set('textColor', v as 'light' | 'dark')}
            options={[
              { value: 'dark', label: 'Escuro' },
              { value: 'light', label: 'Claro' },
            ]}
          />
        </Grid>
      </Section>

      <CreditsEditor credits={project.credits ?? []} onChange={(credits) => onChange({ ...project, credits })} />

      {customPage ? (
        <Notice>
          O corpo desta página é montado à mão em <code className="font-mono">src/components/{customPage}</code>, então as imagens dela não
          são editáveis por aqui. Para mudar essas imagens, peça pelo chat — ou substitua o arquivo com o mesmo nome em{' '}
          <span className="font-mono">public/</span> pelo botão “Escolher existente”.
        </Notice>
      ) : caseStudy ? (
        <CaseStudyEditor value={caseStudy} dir={mediaDir} onChange={onCaseStudy} onRemove={() => onCaseStudy(undefined)} />
      ) : (
        <GalleryEditor
          images={images}
          dir={mediaDir}
          projectId={project.id}
          onChange={(imgs) => onChange({ ...project, images: imgs })}
          onConvert={() => onCaseStudy(newCaseStudy(images[0]?.url))}
        />
      )}

      {caseStudy && images.length > 0 && !customPage && (
        <details className="rounded-2xl border border-neutral-200 bg-white p-5 text-[13px]">
          <summary className="cursor-pointer select-none font-medium text-neutral-500">
            Galeria antiga ({images.length} itens) — não aparece no site enquanto houver case study
          </summary>
          <div className="mt-4">
            <GalleryEditor images={images} dir={mediaDir} projectId={project.id} onChange={(imgs) => onChange({ ...project, images: imgs })} />
          </div>
        </details>
      )}

      <div className="flex justify-end pt-4">
        <Button
          variant="danger"
          onClick={() => {
            if (confirm(`Excluir o projeto “${project.title}”? (os arquivos de imagem continuam no disco)`)) onDelete();
          }}
        >
          Excluir projeto
        </Button>
      </div>
    </div>
  );
};

/* ───────────────────────────── credits ───────────────────────────── */

const CreditsEditor: React.FC<{ credits: ProjectCredit[]; onChange: (c: ProjectCredit[]) => void }> = ({ credits, onChange }) => {
  const setAt = (i: number, patch: Partial<ProjectCredit>) =>
    onChange(
      credits.map((c, j) => {
        if (j !== i) return c;
        const next = { ...c, ...patch } as Record<string, unknown>;
        if (next.roleEn === '') delete next.roleEn;
        if (next.nameEn === '') delete next.nameEn;
        return next as unknown as ProjectCredit;
      }),
    );
  return (
    <Section title="Créditos" hint="Ficha técnica no fim da página do projeto.">
      <div className="space-y-2">
        <div className="hidden grid-cols-[1fr_1fr_1.4fr_1fr_auto] gap-2 px-1 text-[11px] font-medium uppercase tracking-wide text-neutral-400 sm:grid">
          <span>Função · PT</span>
          <span>Função · EN</span>
          <span>Nome</span>
          <span>Nome · EN (se mudar)</span>
          <span className="w-[88px]" />
        </div>
        {credits.map((c, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_1.4fr_1fr_auto] sm:items-center">
            <input className="admin-input" value={c.role} onChange={(e) => setAt(i, { role: e.target.value })} />
            <input className="admin-input" value={c.roleEn ?? ''} onChange={(e) => setAt(i, { roleEn: e.target.value })} />
            <input className="admin-input" value={c.name} onChange={(e) => setAt(i, { name: e.target.value })} />
            <input className="admin-input" value={c.nameEn ?? ''} onChange={(e) => setAt(i, { nameEn: e.target.value })} />
            <ItemControls
              index={i}
              count={credits.length}
              onMove={(to) => onChange(move(credits, i, to))}
              onRemove={() => onChange(credits.filter((_, j) => j !== i))}
              removeLabel={`o crédito “${c.role}”`}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {COMMON_ROLES.filter(([pt]) => !credits.some((c) => c.role === pt)).map(([pt, en]) => (
          <Button key={pt} small onClick={() => onChange([...credits, { role: pt, roleEn: en, name: '' }])}>
            + {pt}
          </Button>
        ))}
        <Button small variant="ghost" onClick={() => onChange([...credits, { role: '', roleEn: '', name: '' }])}>
          + Outra função
        </Button>
      </div>
    </Section>
  );
};

/* ───────────────────────────── simple gallery ───────────────────────────── */

const GalleryEditor: React.FC<{
  images: ProjectImageItem[];
  dir: string;
  projectId: string;
  onChange: (imgs: ProjectImageItem[]) => void;
  onConvert?: () => void;
}> = ({ images, dir, projectId, onChange, onConvert }) => {
  const newItem = (url = ''): ProjectImageItem => ({ id: uniqueId(projectId, images), url, alt: '' });
  const { over, busy, handlers } = useDropUpload(dir, (paths) => {
    const added: ProjectImageItem[] = [];
    for (const url of paths) added.push({ id: uniqueId(projectId, [...images, ...added]), url, alt: '' });
    onChange([...images, ...added]);
  });
  const setAt = (i: number, patch: Partial<ProjectImageItem>) =>
    onChange(
      images.map((img, j) => {
        if (j !== i) return img;
        const next = { ...img, ...patch } as Record<string, unknown>;
        for (const k of ['caption', 'captionEn', 'embedHTML']) if (next[k] === '') delete next[k];
        return next as unknown as ProjectImageItem;
      }),
    );

  return (
    <Section
      title="Galeria"
      hint={`Imagens e vídeos da página, na ordem em que aparecem. Novos arquivos vão para ${dir}.`}
      actions={
        onConvert && (
          <Button small onClick={onConvert} title="Layout com hero, INSIGHT/IDEIA e blocos">
            Transformar em case study
          </Button>
        )
      }
    >
      <div {...handlers} className={`space-y-3 rounded-xl ${over ? 'ring-2 ring-sky-500 ring-offset-2' : ''}`}>
        {images.map((img, i) => (
          <GalleryItem
            key={img.id + i}
            img={img}
            index={i}
            count={images.length}
            dir={dir}
            onPatch={(patch) => setAt(i, patch)}
            onMove={(to) => onChange(move(images, i, to))}
            onRemove={() => onChange(images.filter((_, j) => j !== i))}
          />
        ))}
        <AddButton onClick={() => onChange([...images, newItem()])}>{busy ? 'Enviando…' : 'Adicionar item (ou arraste vários arquivos aqui)'}</AddButton>
      </div>
    </Section>
  );
};

const GalleryItem: React.FC<{
  img: ProjectImageItem;
  index: number;
  count: number;
  dir: string;
  onPatch: (p: Partial<ProjectImageItem>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}> = ({ img, index, count, dir, onPatch, onMove, onRemove }) => {
  const [vertical, setVertical] = useState(false);
  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[12px] font-semibold text-neutral-500">
          Item {String(index + 1).padStart(2, '0')}
          {img.embedHTML && <span className="ml-2 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] text-violet-700">vídeo incorporado</span>}
        </span>
        <ItemControls index={index} count={count} onMove={onMove} onRemove={onRemove} removeLabel={`o item ${index + 1}`} />
      </div>
      <div className="space-y-3">
        <MediaField label={img.embedHTML ? 'Arquivo (fallback do vídeo)' : 'Arquivo'} dir={dir} value={img.url} onChange={(url) => onPatch({ url })} />
        <BilingualField label="Legenda" pt={img.caption} en={img.captionEn} onPt={(caption) => onPatch({ caption })} onEn={(captionEn) => onPatch({ captionEn })} />
        <TextField label="Texto alternativo" value={img.alt} onChange={(alt) => onPatch({ alt })} />
        <details className="text-[12px]" open={Boolean(img.embedHTML) || undefined}>
          <summary className="cursor-pointer select-none font-medium text-neutral-500">Vídeo do Vimeo / YouTube</summary>
          <div className="mt-3 space-y-3">
            <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
              <PasteVideoLink onParsed={(v) => onPatch({ embedHTML: embedHtmlFor(v.provider, v.id, img.alt || 'Video', vertical) })} />
              <label className="flex h-[38px] items-center gap-2 text-[13px] text-neutral-700">
                <input type="checkbox" checked={vertical} onChange={(e) => setVertical(e.target.checked)} /> vídeo vertical
              </label>
            </div>
            <TextField label="Código de incorporação (embed)" mono multiline={3} value={img.embedHTML} onChange={(embedHTML) => onPatch({ embedHTML })} />
          </div>
        </details>
      </div>
    </div>
  );
};

function uniqueId(projectId: string, items: { id: string }[]) {
  const prefix = projectId.split('-')[0];
  for (let n = items.length + 1; ; n++) {
    const id = `${prefix}-${String(n).padStart(2, '0')}`;
    if (!items.some((i) => i.id === id)) return id;
  }
}
