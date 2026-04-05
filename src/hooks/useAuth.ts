import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth.store'

export function useAuth() {
  const { user, role, tenantId, clear } = useAuthStore()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        setLoading(false)
        return
      }
      // El rol y tenantId se hidratarán desde el backend al hacer login
      // y se persisten en el store via setSession()
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') clear()
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  return { user, role, tenantId, loading }
}
