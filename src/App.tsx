import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { PrivateRoute } from '@/components/shared/PrivateRoute'
import { AdminLayout } from '@/components/layouts/AdminLayout'

const LoginPage = lazy(() => import('@/routes/login/LoginPage'))
const TenantsPage = lazy(() => import('@/routes/super-admin/TenantsPage'))

const Spinner = () => (
  <div className="flex h-screen items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-gray-900" />
  </div>
)

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Suspense fallback={<Spinner />}><LoginPage /></Suspense>,
  },
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },

  // Rutas admin y super_admin
  {
    element: <PrivateRoute roles={['admin', 'super_admin']} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            path: '/dashboard',
            element: <div className="text-gray-500">Dashboard — próximamente</div>,
          },
          {
            path: '/members',
            element: <div className="text-gray-500">Miembros — próximamente</div>,
          },
          {
            path: '/program',
            element: <div className="text-gray-500">Programa — próximamente</div>,
          },
        ],
      },
    ],
  },

  // Rutas super_admin
  {
    element: <PrivateRoute roles={['super_admin']} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            path: '/super-admin/tenants',
            element: <Suspense fallback={<Spinner />}><TenantsPage /></Suspense>,
          },
        ],
      },
    ],
  },

  // Rutas staff
  {
    element: <PrivateRoute roles={['admin', 'super_admin', 'staff']} />,
    children: [
      {
        path: '/scanner',
        element: <div className="text-gray-500">Escáner — próximamente</div>,
      },
    ],
  },

  {
    path: '/register/:slug',
    element: <div className="text-gray-500">Registro — próximamente</div>,
  },

  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
