import { createClient } from '@supabase/supabase-js'

// Valores PÚBLICOS (la clave publishable está hecha para ir en el navegador; RLS protege los datos).
// Van en el código para no depender de las variables VITE_ de Vercel.
const SUPABASE_URL = 'https://kfqbxjheazxlauakxdmh.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_RFRitsQPhu_mGE_zq3KBpQ_7RAXydoH'

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
