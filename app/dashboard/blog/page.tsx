'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api/client';
import { formatDate, getErrorMessage } from '@/lib/utils';
import ImageField from '@/components/ImageField';

interface Post {
  id: string;
  title: string;
  summary: string;
  body: string;
  tag: string | null;
  image: string | null;
  language: 'en' | 'fr';
  isPublished: boolean;
  publishedAt: string | null;
}

const EMPTY = { title: '', summary: '', body: '', tag: '', image: '', language: 'en', isPublished: false };
const input = 'w-full px-3 py-2 rounded-lg border border-[#e2e8f0] text-sm focus:outline-none focus:ring-2 focus:ring-purple-500';

export default function BlogPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const set = (k: keyof typeof EMPTY, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'blog'] });
  const reset = () => { setForm(EMPTY); setEditing(null); };

  const { data: posts = [], isLoading, isError } = useQuery({
    queryKey: ['admin', 'blog'],
    queryFn: async () => (await api.get('/admin/blog')).data.data.posts as Post[],
  });
  const save = useMutation({
    mutationFn: () => (editing ? api.patch(`/admin/blog/${editing}`, form) : api.post('/admin/blog', form)),
    onSuccess: () => { toast.success('Saved'); reset(); refresh(); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/blog/${id}`),
    onSuccess: () => { toast.success('Deleted'); refresh(); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const edit = (p: Post) => {
    setEditing(p.id);
    setForm({ title: p.title, summary: p.summary, body: p.body, tag: p.tag ?? '', image: p.image ?? '', language: p.language, isPublished: p.isPublished });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Blog</h1>
        <p className="text-sm text-slate-500 mt-0.5">Articles shown on the website. Only published ones are visible.</p>
      </div>

      <div className="bg-white border border-[#e2e8f0] rounded-xl p-4 space-y-3">
        <input className={input} placeholder="Title" value={form.title} onChange={(e) => set('title', e.target.value)} />
        <textarea className={input} rows={2} placeholder="Short summary shown on the blog page" value={form.summary} onChange={(e) => set('summary', e.target.value)} />
        <textarea className={input} rows={12} placeholder="Article text. Leave a blank line between paragraphs." value={form.body} onChange={(e) => set('body', e.target.value)} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={input} placeholder="Tag, e.g. ICT" value={form.tag} onChange={(e) => set('tag', e.target.value)} />
          <select className={input} value={form.language} onChange={(e) => set('language', e.target.value)}>
            <option value="en">English</option>
            <option value="fr">French</option>
          </select>
        </div>
        <ImageField label="Picture (optional)" value={form.image} onChange={(url) => set('image', url)} />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.isPublished} onChange={(e) => set('isPublished', e.target.checked)} /> Published
        </label>
        <div className="flex gap-2">
          <button onClick={() => save.mutate()} disabled={save.isPending || !form.title.trim() || !form.summary.trim() || !form.body.trim()}
            className="h-10 px-4 rounded-lg bg-purple-600 text-white text-sm font-medium disabled:opacity-60">
            {editing ? 'Save changes' : 'Add article'}
          </button>
          {editing && <button onClick={reset} className="h-10 px-4 rounded-lg border border-slate-300 text-sm">Cancel</button>}
        </div>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading…</p>}
      {isError && <p className="text-sm text-red-600">Could not load articles.</p>}
      {!isLoading && !isError && posts.length === 0 && <p className="text-sm text-slate-500">No articles yet.</p>}

      <div className="space-y-2">
        {posts.map((p) => (
          <div key={p.id} className="bg-white border border-[#e2e8f0] rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-slate-900">{p.title}</p>
              <p className="text-xs text-slate-500">
                {[p.language.toUpperCase(), p.tag, p.isPublished && p.publishedAt ? `Published ${formatDate(p.publishedAt)}` : 'Draft'].filter(Boolean).join(' · ')}
              </p>
            </div>
            <button onClick={() => edit(p)} className="text-sm text-purple-600">Edit</button>
            <button onClick={() => window.confirm(`Delete "${p.title}"?`) && remove.mutate(p.id)} className="text-sm text-red-600">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
