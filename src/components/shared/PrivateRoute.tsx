import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import type { UserRole } from '@/store/auth.store'

interface Props {
  roles: UserRole[]
}

export function PrivateRoute({ roles }: Props) {
  const { user, role, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-gray-900" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  if (role && !roles.includes(role)) return <Navigate to="/dashboard" replace />

  return <Outlet />
}
