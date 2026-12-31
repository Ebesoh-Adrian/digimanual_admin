'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import api from '@/lib/api/client';
import { getErrorMessage } from '@/lib/utils';

/** Upload a photo or paste its https address. */
export default function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api.post('/admin/uploads/image', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      onChange(res.data.data.url);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://..."
        className="w-full h-10 px-3 rounded-lg border border-[#e2e8f0] text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
      <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading}
        onChange={(e) => upload(e.target.files?.[0])} className="mt-1 text-xs text-slate-500" />
      {uploading && <p className="text-xs text-slate-500">Uploading…</p>}
    </div>
  );
}
