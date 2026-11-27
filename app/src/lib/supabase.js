import { createClient } from '@supabase/supabase-js'

// Cliente para el navegador: usa la clave pública (anon). RLS protege los datos de cada estudiante.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
