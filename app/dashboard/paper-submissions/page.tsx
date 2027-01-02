'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api/client';
import { formatDate, getErrorMessage } from '@/lib/utils';

interface Submission {
  id: string;
  kind: 'paper' | 'manual';
  rewardXaf: number;
  title: string;
  subject: string;
  level: string;
  examYear: number;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string | null;
  studentName: string | null;
  previewUrl: string;
  fileUrl: string;
  createdAt: string;
}

export default function PaperSubmissionsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Submission['status']>('pending');

  const { data: items = [], isLoading, isError } = useQuery({
    queryKey: ['admin', 'paper-submissions', status],
    queryFn: async () => (await api.get(`/admin/paper-submissions?status=${status}`)).data.data.submissions as Submission[],
  });

  const review = useMutation({
    mutationFn: (v: { id: string; decision: string; note?: string }) => api.patch(`/admin/paper-submissions/${v.id}`, v),
    onSuccess: () => { toast.success('Review saved'); qc.invalidateQueries({ queryKey: ['admin', 'paper-submissions'] }); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const reject = (id: string) => {
    const note = window.prompt('Why is this upload not accepted? The student will see this.');
    if (note?.trim()) review.mutate({ id, decision: 'rejected', note });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Student Uploads</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Past papers and manuals sent by students. Accepting one adds cash to their balance, so check they may share it. Publish it under Past Papers or Manuals afterwards.
        </p>
      </div>

      <div className="flex gap-2">
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`h-9 px-4 rounded-lg text-sm border capitalize ${status === s ? 'bg-purple-600 text-white border-purple-600' : 'border-[#e2e8f0] text-slate-600'}`}>
            {s}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading…</p>}
      {isError && <p className="text-sm text-red-600">Could not load uploads.</p>}
      {!isLoading && !isError && items.length === 0 && <p className="text-sm text-slate-500">No {status} uploads.</p>}

      <div className="space-y-2">
        {items.map((p) => (
          <div key={p.id} className="bg-white border border-[#e2e8f0] rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-slate-900">{p.title}</p>
              <p className="text-xs text-slate-500">
                {[p.kind === 'manual' ? 'Manual' : 'Past paper', p.rewardXaf ? `${p.rewardXaf} XAF` : null, p.subject, p.level, p.examYear, p.studentName, formatDate(p.createdAt)].filter(Boolean).join(' · ')}
              </p>
              {p.reviewNote && <p className="text-xs text-slate-500">Note: {p.reviewNote}</p>}
            </div>
            <a href={p.fileUrl} target="_blank" rel="noreferrer" className="text-sm text-purple-600">Open file</a>
            {p.status === 'pending' && (
              <>
                <button disabled={review.isPending} onClick={() => review.mutate({ id: p.id, decision: 'approved' })}
                  className="h-9 px-4 rounded-lg bg-green-600 text-white text-sm disabled:opacity-60">Accept</button>
                <button disabled={review.isPending} onClick={() => reject(p.id)}
                  className="h-9 px-4 rounded-lg border border-red-300 text-red-600 text-sm">Reject</button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
