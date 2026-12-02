import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Clapperboard, FolderOpen, Loader2, Plus, Save, Star } from 'lucide-react';
import type { Project } from '../types';
import type { CaseStudy } from '../data/caseStudies';
import { AdminData, DataName, loadData, saveData, slugify } from './api';
import { MotionEditor } from './MotionEditor';
import { ProjectEditor } from './ProjectEditor';
import { Button, FilePicker, ItemControls, move, Thumb } from './ui';

type View = { kind: 'project'; index: number } | { kind: 'motion' };

const NAMES: DataName[] = ['projects', 'caseStudies', 'motion'];
const snapshot = (d: AdminData) => Object.fromEntries(NAMES.map((n) => [n, JSON.stringify(d[n])])) as Record<DataName, string>;

export default function AdminApp() {
  const [data, setData] = useState<AdminData | null>(null);
  const [saved, setSaved] = useState<Record<DataName, string> | null>(null);
  const [view, setView] = useState<View>({ kind: 'project', index: 0 });
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState('');
  const [error, setError] = useState('');
  const [browsing, setBrowsing] = useState(false);

  useEffect(() => {
    loadData()
      .then((d) => {
        setData(d);
        setSaved(snapshot(d));
      })
      .catch((e) => setError(`Não consegui carregar os dados (${e.message}). O admin só funciona com “npm run dev”.`));
  }, []);

  const dirty = useMemo(() => {
    if (!data || !saved) return [] as DataName[];
    const now = snapshot(data);
    return NAMES.filter((n) => now[n] !== saved[n]);
  }, [data, saved]);

  const problems = useMemo(() => (data ? validate(data) : []), [data]);

  const save = useCallback(async () => {
    if (!data || !dirty.length || saving) return;
    if (problems.length) {
      alert('Corrija antes de salvar:\n\n• ' + problems.join('\n• '));
      return;
    }
    setSaving(true);
    try {
      for (const n of dirty) await saveData(n, data[n]);
      setSaved(snapshot(data));
      setNewIds(new Set());
      setFlash('Salvo — o site em localhost já foi atualizado');
      setTimeout(() => setFlash(''), 3000);
    } catch (e) {
      alert(`Erro ao salvar: ${e instanceof Error ? e.message : e}`);
    } finally {
      setSaving(false);
    }
  }, [data, dirty, saving, problems]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty.length) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [save, dirty.length]);

  if (error) return <div className="p-10 text-[14px] text-red-700">{error}</div>;
  if (!data) return <Loader2 className="m-10 animate-spin text-neutral-400" />;

  const { projects, featured } = data.projects;
  const current = view.kind === 'project' ? projects[view.index] : undefined;

  /* ── mutations ── */

  const setProjectsFile = (patch: Partial<AdminData['projects']>) => setData((d) => d && { ...d, projects: { ...d.projects, ...patch } });

  const updateProject = (index: number, next: Project) => {
    setData((d) => {
      if (!d) return d;
      const prev = d.projects.projects[index];
      const list = d.projects.projects.map((p, i) => (i === index ? next : p));
      let { caseStudies, motion } = d;
      let feat = d.projects.featured;
      // Keep references in sync when the id (URL) changes.
      if (prev.id !== next.id) {
        if (caseStudies[prev.id]) {
          caseStudies = Object.fromEntries(Object.entries(caseStudies).map(([k, v]) => [k === prev.id ? next.id : k, v]));
        }
        feat = feat.map((id) => (id === prev.id ? next.id : id));
        motion = { ...motion, items: motion.items.map((m) => (m.projectId === prev.id ? { ...m, projectId: next.id } : m)) };
      }
      return { ...d, caseStudies, motion, projects: { featured: feat, projects: list } };
    });
    const prevId = projects[index].id;
    if (prevId !== next.id && newIds.has(prevId)) setNewIds(new Set([...newIds].map((id) => (id === prevId ? next.id : id))));
  };

  const setCaseStudy = (id: string, cs: CaseStudy | undefined) =>
    setData((d) => {
      if (!d) return d;
      const next = { ...d.caseStudies };
      if (cs) next[id] = cs;
      else delete next[id];
      return { ...d, caseStudies: next };
    });

  const addProject = () => {
    const title = prompt('Nome do novo projeto:');
    if (!title) return;
    let id = slugify(title) || 'novo-projeto';
    for (let n = 2; projects.some((p) => p.id === id); n++) id = `${slugify(title)}-${n}`;
    const year = String(new Date().getFullYear());
    const project: Project = {
      id,
      title,
      subtitle: '',
      category: '',
      year,
      client: '',
      accentColor: '#111111',
      textColor: 'dark',
      bgColor: '#f5f5f5',
      summary: '',
      description: '',
      tags: [],
      credits: [
        { role: 'Cliente', roleEn: 'Client', name: '' },
        { role: 'Direção de Arte', roleEn: 'Art Direction', name: 'Ricardo Azambuja' },
        { role: 'Ano', roleEn: 'Year', name: year },
      ],
      images: [],
    };
    setProjectsFile({ projects: [...projects, project] });
    setNewIds(new Set([...newIds, id]));
    setView({ kind: 'project', index: projects.length });
  };

  const deleteProject = (index: number) => {
    const id = projects[index].id;
    setData((d) => {
      if (!d) return d;
      const caseStudies = { ...d.caseStudies };
      delete caseStudies[id];
      return {
        ...d,
        caseStudies,
        projects: { featured: d.projects.featured.filter((f) => f !== id), projects: d.projects.projects.filter((_, i) => i !== index) },
      };
    });
    setView({ kind: 'project', index: Math.max(0, index - 1) });
  };

  const toggleFeatured = (id: string, on: boolean) =>
    setProjectsFile({ featured: on ? [...featured.filter((f) => f !== id), id] : featured.filter((f) => f !== id) });

  /* ── render ── */

  return (
    <div className="flex h-screen bg-neutral-100 text-neutral-900">
      <aside className="flex w-72 shrink-0 flex-col border-r border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-4">
          <div className="text-[15px] font-semibold">Portfolio · Admin</div>
          <a href="/" target="_blank" rel="noreferrer" className="text-[12px] text-neutral-500 hover:text-neutral-900">
            abrir o site ↗
          </a>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Projetos</span>
            <button onClick={addProject} className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900" title="Novo projeto">
              <Plus size={15} />
            </button>
          </div>
          {projects.map((p, i) => {
            const active = view.kind === 'project' && view.index === i;
            const star = featured.indexOf(p.id);
            return (
              <div
                key={p.id + i}
                onClick={() => setView({ kind: 'project', index: i })}
                className={`group flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 ${active ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-100'}`}
              >
                <Thumb src={p.coverImage} className="h-8 w-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{p.title || 'Sem título'}</div>
                  <div className={`truncate text-[11px] ${active ? 'text-neutral-400' : 'text-neutral-400'}`}>
                    {String(i + 1).padStart(2, '0')} · {p.client || '—'}
                  </div>
                </div>
                {star >= 0 && (
                  <span title={`Destaque nº ${star + 1} na home`} className="flex items-center gap-0.5 text-[10px] text-amber-500">
                    <Star size={11} fill="currentColor" />
                    {star + 1}
                  </span>
                )}
                <div className={`hidden ${active ? '' : 'group-hover:block'}`} onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-col">
                    <button
                      className="text-[10px] leading-none text-neutral-400 hover:text-neutral-900 disabled:opacity-20"
                      disabled={i === 0}
                      onClick={() => {
                        setProjectsFile({ projects: move(projects, i, i - 1) });
                      }}
                    >
                      ▲
                    </button>
                    <button
                      className="text-[10px] leading-none text-neutral-400 hover:text-neutral-900 disabled:opacity-20"
                      disabled={i === projects.length - 1}
                      onClick={() => setProjectsFile({ projects: move(projects, i, i + 1) })}
                    >
                      ▼
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {featured.length > 0 && (
            <div className="mt-5">
              <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Ordem dos destaques na home</div>
              {featured.map((id, i) => (
                <div key={id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-[12px] text-neutral-700">
                  <span className="truncate">
                    <span className="mr-1.5 text-amber-500">{i + 1}</span>
                    {projects.find((p) => p.id === id)?.title ?? id}
                  </span>
                  <ItemControls
                    index={i}
                    count={featured.length}
                    onMove={(to) => setProjectsFile({ featured: move(featured, i, to) })}
                    onRemove={() => toggleFeatured(id, false)}
                    removeLabel="dos destaques"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 space-y-1">
            <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Outras páginas</div>
            <button
              onClick={() => setView({ kind: 'motion' })}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[13px] font-medium ${view.kind === 'motion' ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-100'}`}
            >
              <Clapperboard size={15} /> Motion
            </button>
            <button onClick={() => setBrowsing(true)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[13px] font-medium hover:bg-neutral-100">
              <FolderOpen size={15} /> Arquivos (public/)
            </button>
          </div>
        </nav>

        <div className="space-y-2 border-t border-neutral-200 p-4">
          {problems.length > 0 && <div className="text-[12px] text-red-600">⚠ {problems[0]}</div>}
          <Button variant="primary" className="w-full" disabled={!dirty.length || saving} onClick={save}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : dirty.length ? <Save size={14} /> : <Check size={14} />}
            {dirty.length ? 'Salvar alterações' : 'Tudo salvo'}
          </Button>
          <div className="text-center text-[11px] text-neutral-400">{flash || (dirty.length ? 'Ctrl+S também salva' : 'Publicar = commit + push')}</div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-8 py-8">
          {view.kind === 'motion' ? (
            <MotionEditor value={data.motion} projects={projects} onChange={(motion) => setData((d) => d && { ...d, motion })} />
          ) : current ? (
            <ProjectEditor
              key={view.index}
              project={current}
              isNew={newIds.has(current.id)}
              onChange={(p) => updateProject(view.index, p)}
              caseStudy={data.caseStudies[current.id]}
              onCaseStudy={(cs) => setCaseStudy(current.id, cs)}
              featured={featured.includes(current.id)}
              onFeatured={(on) => toggleFeatured(current.id, on)}
              onDelete={() => deleteProject(view.index)}
            />
          ) : (
            <p className="text-neutral-500">Nenhum projeto.</p>
          )}
        </div>
      </main>

      {browsing && <FilePicker startDir="/" onClose={() => setBrowsing(false)} />}
    </div>
  );
}

function validate(d: AdminData): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const p of d.projects.projects) {
    if (!p.id) out.push(`“${p.title || 'Projeto sem título'}” está sem ID`);
    else if (seen.has(p.id)) out.push(`ID repetido: ${p.id}`);
    seen.add(p.id);
    if (!p.title.trim()) out.push(`O projeto ${p.id} está sem título`);
  }
  const motionIds = new Set<string>();
  for (const m of d.motion.items) {
    if (motionIds.has(m.id)) out.push(`Clipe com ID repetido: ${m.id}`);
    motionIds.add(m.id);
  }
  return out;
}
