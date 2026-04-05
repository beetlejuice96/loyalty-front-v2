# Frontend — Vite + React

## Stack

- **Bundler**: Vite con template `react-ts`
- **UI**: React 18 + TypeScript estricto
- **Routing**: React Router v6
- **Estilos**: Tailwind CSS + shadcn/ui
- **Auth**: `@supabase/supabase-js` (browser client)
- **Estado global**: `zustand` — solo para estado del cliente (sesión, rol, tenantId)
- **Fetching / estado del servidor**: `@tanstack/react-query`

## Inicialización del proyecto

```bash
pnpm create vite@latest frontend --template react-ts
cd frontend
pnpm install
```

## Estructura de carpetas

```
src/
├── main.tsx
├── App.tsx                         # Router raíz + providers
├── vite-env.d.ts                   # Tipos de import.meta.env
│
├── routes/                         # Páginas (una por ruta)
│   ├── login/
│   │   └── LoginPage.tsx
│   ├── register/
│   │   └── RegisterPage.tsx        # Público — /register/:slug
│   ├── dashboard/
│   │   └── DashboardPage.tsx
│   ├── members/
│   │   ├── MembersPage.tsx
│   │   └── MemberDetailPage.tsx
│   ├── program/
│   │   ├── ProgramPage.tsx
│   │   └── WalletConfigPage.tsx
│   ├── scanner/
│   │   └── ScannerPage.tsx
│   └── super-admin/
│       └── TenantsPage.tsx
│
├── components/                     # Componentes reutilizables
│   ├── ui/                         # shadcn/ui (auto-generado, no editar)
│   ├── layouts/
│   │   ├── AdminLayout.tsx         # Sidebar + navbar para rutas de admin
│   │   └── PublicLayout.tsx        # Layout minimalista para login y registro
│   └── shared/                     # Componentes propios reutilizables
│
├── lib/
│   ├── supabase.ts                 # Cliente Supabase (browser)
│   ├── api.ts                      # Fetch wrapper con auth header
│   └── utils.ts                    # cn() de shadcn y utils generales
│
├── store/                          # Zustand stores (solo estado global del cliente)
│   └── auth.store.ts               # user, role, tenantId — se hidrata al iniciar la app
│
├── hooks/                          # Custom hooks
│   └── useAuth.ts                  # Wrapper sobre el auth store + Supabase session
│
└── types/
    └── api.ts                      # Tipos de todas las respuestas del backend
```

## Variables de entorno

Todas las variables públicas deben llevar el prefijo `VITE_` — sin ese prefijo Vite no las expone al bundle.

```env
# .env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_URL=              # URL del backend NestJS (ej: http://localhost:3000)
```

Tipado en `vite-env.d.ts`:

```typescript
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

Acceso en el código: `import.meta.env.VITE_API_URL` (nunca `process.env`).

## vite.config.ts

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,   // habilita los path aliases del tsconfig
  },
})
```

Con `tsconfigPaths: true` se pueden usar aliases definidos en `tsconfig.json`:

```json
// tsconfig.json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

## Routing (React Router v6)

```tsx
// App.tsx
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { PrivateRoute } from '@/components/shared/PrivateRoute'

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register/:slug', element: <RegisterPage /> },
  {
    element: <PrivateRoute roles={['admin', 'super_admin']} />,
    children: [
      { element: <AdminLayout />, children: [
        { path: '/dashboard', element: <DashboardPage /> },
        { path: '/members', element: <MembersPage /> },
        { path: '/members/:id', element: <MemberDetailPage /> },
        { path: '/program', element: <ProgramPage /> },
        { path: '/program/wallet', element: <WalletConfigPage /> },
      ]},
    ],
  },
  {
    element: <PrivateRoute roles={['admin', 'super_admin', 'staff']} />,
    children: [
      { path: '/scanner', element: <ScannerPage /> },
    ],
  },
  {
    element: <PrivateRoute roles={['super_admin']} />,
    children: [
      { element: <AdminLayout />, children: [
        { path: '/super-admin/tenants', element: <TenantsPage /> },
      ]},
    ],
  },
])
```

### PrivateRoute

Componente que verifica sesión y rol. Si no hay sesión redirige a `/login`. Si el rol no alcanza muestra 403.

```tsx
// components/shared/PrivateRoute.tsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export function PrivateRoute({ roles }: { roles: string[] }) {
  const { user, role, loading } = useAuth()
  if (loading) return <FullScreenSpinner />
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(role)) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
```

## Estado global — Zustand

Zustand se usa **exclusivamente para estado del cliente** que necesita ser accesible en múltiples componentes sin prop drilling. En este proyecto eso se reduce al auth store.

```typescript
// store/auth.store.ts
import { create } from 'zustand'

interface AuthState {
  user: { id: string; email: string } | null
  role: 'super_admin' | 'admin' | 'staff' | null
  tenantId: string | null
  setSession: (user: AuthState['user'], role: AuthState['role'], tenantId: string | null) => void
  clear: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  role: null,
  tenantId: null,
  setSession: (user, role, tenantId) => set({ user, role, tenantId }),
  clear: () => set({ user: null, role: null, tenantId: null }),
}))
```

El store se hidrata en `useAuth.ts` al detectar la sesión de Supabase. El resto de la app lo consume directo:

```typescript
const { user, role, tenantId } = useAuthStore()
```

**Regla**: si el estado solo lo usa un componente → `useState`. Si lo necesitan varios componentes desconectados → Zustand. **No usar Zustand para datos del servidor** — eso es React Query.

## Auth con Supabase

```typescript
// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
```

```typescript
// hooks/useAuth.ts
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'

export function useAuth() {
  const { user, role, tenantId, setSession, clear } = useAuthStore()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        // el rol y tenantId vienen del backend al hacer login
        // y se persisten en el store
      }
      setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') clear()
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  return { user, role, tenantId, loading }
}
```

## Fetch al backend (API wrapper)

```typescript
// lib/api.ts
import { supabase } from './supabase'

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options?.headers,
    },
  })

  if (!res.ok) throw new Error(await res.text())
  return res.json()
}
```

Usar siempre este wrapper — nunca `fetch` directo al backend para asegurar que el token se incluya.

## Componentes UI

Usar shadcn/ui como base. Instalar con:

```bash
pnpm dlx shadcn-ui@latest add button input table dialog badge card form toast skeleton
```

Los archivos generados quedan en `src/components/ui/` — no editarlos directamente.

## Pantalla de Escáner (consideraciones especiales)

- Layout full-screen sin sidebar (el `PrivateRoute` de staff no renderiza `AdminLayout`)
- Librería recomendada: `@zxing/browser` para leer QR desde la cámara
- Flujo: escanear → preview del miembro → confirmar → feedback → volver a escanear
- Pausar el video de la cámara mientras se muestra el preview para evitar re-escaneos

## Página de registro público (`/register/:slug`)

- No requiere auth
- Debe ser responsive — los clientes la abren desde su teléfono
- Al registrar exitosamente, mostrar:
  - "Agregar a Google Wallet" → link externo `pay.google.com/gp/v/save/{jwt}`
  - "Descargar para Apple Wallet" → descarga del `.pkpass` via `GET /members/:id/pass/apple`
- Detectar plataforma por user agent para destacar el botón relevante

## Convenciones

- Sin `any` en TypeScript
- Todos los tipos de respuestas del backend definidos en `src/types/api.ts`
- Links internos con `<Link>` de React Router, no `<a>`
- Imágenes con `<img>` estándar (no hay `next/image`)
- Loading states con Suspense + skeleton components de shadcn
- Sin `useEffect` para fetching — usar React Query (`useQuery`, `useMutation`)
