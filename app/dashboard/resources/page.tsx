'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api/client';
import { getErrorMessage } from '@/lib/utils';
import ImageField from '@/components/ImageField';

interface Resource {
  id: string;
  type: string;
  title: string;
  organisation: string | null;
  location: string | null;
  description: string | null;
  linkUrl: string | null;
  imageUrl: string | null;
  deadline: string | null;
  isPublished: boolean;
}

const TYPES = [
  ['job', 'Job'],
  ['internship', 'Internship'],
  ['professional', 'Professional'],
  ['course', 'Free lesson'],
];

const EMPTY = { type: 'job', title: '', organisation: '', location: '', description: '', linkUrl: '', imageUrl: '', deadline: '', isPublished: true };

const input = 'w-full h-10 px-3 rounded-lg border border-[#e2e8f0] text-sm focus:outline-none focus:ring-2 focus:ring-purple-500';

export default function ResourcesPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const set = (k: keyof typeof EMPTY, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'resources'] });
  const reset = () => { setForm(EMPTY); setEditing(null); };

  const { data: items = [], isLoading, isError } = useQuery({
    queryKey: ['admin', 'resources'],
    queryFn: async () => (await api.get('/admin/resources')).data.data.resources as Resource[],
  });

  const save = useMutation({
    mutationFn: () => (editing ? api.patch(`/admin/resources/${editing}`, form) : api.post('/admin/resources', form)),
    onSuccess: () => { toast.success('Saved'); reset(); refresh(); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/resources/${id}`),
    onSuccess: () => { toast.success('Deleted'); refresh(); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const edit = (r: Resource) => {
    setEditing(r.id);
    setForm({
      type: r.type, title: r.title, organisation: r.organisation ?? '', location: r.location ?? '',
      description: r.description ?? '', linkUrl: r.linkUrl ?? '', imageUrl: r.imageUrl ?? '',
      deadline: r.deadline ?? '', isPublished: r.isPublished,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Jobs &amp; Resources</h1>
        <p className="text-sm text-slate-500 mt-0.5">Jobs, internships, professional resources and free lessons shown in the app</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="bg-white rounded-xl border border-[#e2e8f0] p-4 grid gap-3 md:grid-cols-2">
        <select value={form.type} onChange={(e) => set('type', e.target.value)} className={input}>
          {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input required value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Title" className={input} />
        <input value={form.organisation} onChange={(e) => set('organisation', e.target.value)} placeholder="Organisation" className={input} />
        <input value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Location" className={input} />
        <textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Description" rows={3}
          className="md:col-span-2 w-full px-3 py-2 rounded-lg border border-[#e2e8f0] text-sm" />
        <input value={form.linkUrl} onChange={(e) => set('linkUrl', e.target.value)} placeholder="Link to apply or join (https://...)" className={input} />
        <label className="text-xs text-slate-600">
          Closing date (optional)
          <input type="date" value={form.deadline} onChange={(e) => set('deadline', e.target.value)} className={input} />
        </label>
        <div className="md:col-span-2">
          <ImageField label="Photo (optional)" value={form.imageUrl} onChange={(v) => set('imageUrl', v)} />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.isPublished} onChange={(e) => set('isPublished', e.target.checked)} />
          Published (visible to students)
        </label>
        <div className="flex gap-2 justify-end">
          {editing && <button type="button" onClick={reset} className="h-10 px-4 rounded-lg border border-slate-300 text-sm">Cancel</button>}
          <button disabled={save.isPending} className="h-10 px-5 rounded-lg bg-purple-600 text-white text-sm font-medium disabled:opacity-60">
            {editing ? 'Update' : 'Add'}
          </button>
        </div>
      </form>

      {isLoading && <p className="text-sm text-slate-500">Loading…</p>}
      {isError && <p className="text-sm text-red-600">Could not load resources.</p>}
      {!isLoading && !isError && items.length === 0 && <p className="text-sm text-slate-500">Nothing posted yet.</p>}
      <div className="space-y-2">
        {items.map((r) => (
          <div key={r.id} className="bg-white border border-[#e2e8f0] rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-slate-900 truncate">{r.title}</p>
              <p className="text-xs text-slate-500">
                {[TYPES.find(([v]) => v === r.type)?.[1], r.organisation, r.deadline && `closes ${r.deadline}`, !r.isPublished && 'draft'].filter(Boolean).join(' · ')}
              </p>
            </div>
            <button onClick={() => edit(r)} className="text-sm text-purple-600">Edit</button>
            <button onClick={() => confirm('Delete this item?') && remove.mutate(r.id)} className="text-sm text-red-600">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
