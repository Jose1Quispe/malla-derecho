import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

// Guarda la sesión actual y el perfil del estudiante, disponibles en toda la app.
export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = cargando
  const [perfil, setPerfil] = useState(undefined) // undefined = cargando

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session === undefined) return // sesión aún cargando
    if (!session) { setPerfil(null); return }
    setPerfil(undefined) // cargando
    supabase.from('perfiles').select('*').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => setPerfil(data))
  }, [session])

  async function guardarPerfil(datos) {
    const { data, error } = await supabase.from('perfiles')
      .upsert({ id: session.user.id, ...datos }).select().single()
    if (error) throw error
    setPerfil(data)
  }

  const value = { session, user: session?.user, perfil, guardarPerfil, salir: () => supabase.auth.signOut() }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
