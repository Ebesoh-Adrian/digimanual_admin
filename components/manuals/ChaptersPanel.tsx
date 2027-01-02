'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api/client';
import { getErrorMessage } from '@/lib/utils';

interface Chapter { id: string; title: string }

/** Chapters group a manual's practicals. */
export function ChaptersPanel({ manualId }: { manualId: string }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const key = ['admin', 'chapters', manualId];
  const { data: chapters = [] } = useQuery({
    queryKey: key,
    queryFn: async () => (await api.get(`/admin/manuals/${manualId}/chapters`)).data.data.chapters as Chapter[],
  });

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };
  const add = () => title.trim() && run(async () => {
    await api.post(`/admin/manuals/${manualId}/chapters`, { title: title.trim(), orderIndex: chapters.length });
    setTitle('');
  });
  const remove = (c: Chapter) => {
    if (window.confirm(`Delete the chapter "${c.title}"? Practicals inside it may be deleted or left without a chapter.`)) {
      run(() => api.delete(`/admin/chapters/${c.id}`));
    }
  };

  return (
    <div className="bg-white border border-[#e2e8f0] rounded-xl p-4 space-y-2">
      <p className="font-semibold text-sm text-slate-900">Chapters ({chapters.length})</p>
      {chapters.map((c) => (
        <div key={c.id} className="flex items-center justify-between gap-2 text-sm">
          <span className="text-slate-700">{c.title}</span>
          <button onClick={() => remove(c)} className="text-xs text-red-600 hover:underline">Delete</button>
        </div>
      ))}
      <div className="flex gap-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New chapter title"
          className="flex-1 h-9 px-3 rounded-lg border border-[#e2e8f0] text-sm" />
        <button onClick={add} disabled={!title.trim()} className="h-9 px-3 rounded-lg bg-purple-600 text-white text-sm disabled:opacity-50">Add</button>
      </div>
    </div>
  );
}
