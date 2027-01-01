'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { restoreSession } from '@/lib/api/session';
import { hasSavedSession, useAuthStore } from '@/lib/stores/authStore';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { accessToken, user } = useAuthStore();
  const [failed, setFailed] = useState(false);

  const isAuthorized = !!accessToken && user?.role === 'admin';

  useEffect(() => {
    if (isAuthorized || failed) return;
    if (!hasSavedSession()) {
      router.replace('/login');
      return;
    }
    restoreSession()
      // An ended session has been cleared by now; anything else can be retried.
      .catch(() => {
        if (hasSavedSession()) setFailed(true);
      })
      .finally(() => {
        if (!hasSavedSession()) router.replace('/login');
      });
  }, [isAuthorized, failed, router]);

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#f8fafb] px-4 text-center">
        {failed ? (
          <>
            <p className="text-sm text-[#64748b]">We could not reach the server. You are still signed in.</p>
            <button
              type="button"
              onClick={() => setFailed(false)}
              className="h-11 px-6 rounded-lg bg-[#2d6a4f] hover:bg-[#1b4332] text-white text-sm font-medium transition-colors"
            >
              Try again
            </button>
          </>
        ) : (
          <div role="status" aria-label="Loading" className="w-8 h-8 border-2 border-[#2d6a4f] border-t-transparent rounded-full animate-spin" />
        )}
      </div>
    );
  }

  return <>{children}</>;
}
