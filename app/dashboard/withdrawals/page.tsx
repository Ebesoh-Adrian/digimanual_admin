'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api/client';
import { formatDate, getErrorMessage } from '@/lib/utils';

interface Withdrawal {
  id: string;
  amount: number;
  phone: string;
  network: 'MTN' | 'Orange';
  status: 'requested' | 'paid' | 'rejected';
  reference: string | null;
  note: string | null;
  name: string | null;
  role: string | null;
  createdAt: string;
}

export default function WithdrawalsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Withdrawal['status']>('requested');

  const { data: items = [], isLoading, isError } = useQuery({
    queryKey: ['admin', 'withdrawals', status],
    queryFn: async () => (await api.get(`/admin/withdrawals?status=${status}`)).data.data.withdrawals as Withdrawal[],
  });

  const decide = useMutation({
    mutationFn: (v: { id: string; decision: 'paid' | 'rejected'; reference?: string; note?: string }) =>
      api.patch(`/admin/withdrawals/${v.id}`, v),
    onSuccess: () => { toast.success('Saved'); qc.invalidateQueries({ queryKey: ['admin', 'withdrawals'] }); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const markPaid = (w: Withdrawal) => {
    const reference = window.prompt(`Send ${w.amount} XAF to ${w.network} ${w.phone} first. Then enter the transaction ID.`);
    if (reference?.trim()) decide.mutate({ id: w.id, decision: 'paid', reference });
  };

  const reject = (id: string) => {
    const note = window.prompt('Why is this not being paid? The person will see this.');
    if (note?.trim()) decide.mutate({ id, decision: 'rejected', note });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Withdrawals</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Money that students and mentors have asked for. Nothing is sent automatically: pay by mobile money, then mark it paid.
        </p>
      </div>

      <div className="flex gap-2">
        {(['requested', 'paid', 'rejected'] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`h-9 px-4 rounded-lg text-sm border capitalize ${status === s ? 'bg-purple-600 text-white border-purple-600' : 'border-[#e2e8f0] text-slate-600'}`}>
            {s}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading…</p>}
      {isError && <p className="text-sm text-red-600">Could not load withdrawals.</p>}
      {!isLoading && !isError && items.length === 0 && <p className="text-sm text-slate-500">Nothing {status}.</p>}

      <div className="space-y-2">
        {items.map((w) => (
          <div key={w.id} className="bg-white border border-[#e2e8f0] rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-slate-900">{w.amount} XAF · {w.network} {w.phone}</p>
              <p className="text-xs text-slate-500">{[w.name, w.role, formatDate(w.createdAt)].filter(Boolean).join(' · ')}</p>
              {w.reference && <p className="text-xs text-slate-500">Transaction: {w.reference}</p>}
              {w.note && <p className="text-xs text-slate-500">Note: {w.note}</p>}
            </div>
            {w.status === 'requested' && (
              <>
                <button disabled={decide.isPending} onClick={() => markPaid(w)}
                  className="h-9 px-4 rounded-lg bg-green-600 text-white text-sm disabled:opacity-60">Mark paid</button>
                <button disabled={decide.isPending} onClick={() => reject(w.id)}
                  className="h-9 px-4 rounded-lg border border-red-300 text-red-600 text-sm">Reject</button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
