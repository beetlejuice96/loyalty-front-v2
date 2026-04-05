import { create } from 'zustand'

export type UserRole = 'super_admin' | 'admin' | 'staff'

interface AuthState {
  user: { id: string; email: string } | null
  role: UserRole | null
  tenantId: string | null
  setSession: (
    user: AuthState['user'],
    role: UserRole | null,
    tenantId: string | null,
  ) => void
  clear: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  role: null,
  tenantId: null,
  setSession: (user, role, tenantId) => set({ user, role, tenantId }),
  clear: () => set({ user: null, role: null, tenantId: null }),
}))
