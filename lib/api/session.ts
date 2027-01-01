import api from '@/lib/api/client';
import { useAuthStore } from '@/lib/stores/authStore';
import type { AdminUser, ApiResponse } from '@/lib/types/api';

let pending: Promise<void> | null = null;

async function restore() {
  // There is no access token after a reload, so the first answer is a 401. The
  // client then renews the session with the saved refresh token and asks again.
  const res = await api.get<ApiResponse<{ user: Omit<AdminUser, 'role'> & { role: string } }>>('/auth/me');
  const { user } = res.data.data;
  const { accessToken, setAuth, logout } = useAuthStore.getState();

  if (!accessToken || user.role !== 'admin') {
    logout();
    return;
  }
  setAuth(accessToken, { id: user.id, displayName: user.displayName, email: user.email, role: 'admin' });
}

/**
 * Signs the admin back in after a page reload. Calls made while one is running
 * share it, because each refresh token works only once.
 */
export function restoreSession(): Promise<void> {
  pending ??= restore().finally(() => {
    pending = null;
  });
  return pending;
}
