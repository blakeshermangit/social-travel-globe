import { supabase } from './lib/supabaseClient'

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data || { id: userId, username: null }
}

export async function saveUsername(userId, username) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, username })
    .select('id, username')
    .single()
  if (error) throw error
  return data
}