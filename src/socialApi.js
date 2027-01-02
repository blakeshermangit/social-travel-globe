import { supabase } from './lib/supabaseClient'

export async function searchUsers(text, myId) {
  // Keep only valid username characters, and escape "_" (a wildcard).
  const clean = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_/g, '\\_')
  if (!clean) return []

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username')
    .ilike('username', `%${clean}%`)
    .neq('id', myId)
    .not('username', 'is', null)
    .limit(10)
  if (error) throw error
  return data
}

export async function getFollowing(userId) {
  const { data: rows, error } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', userId)
  if (error) throw error

  const ids = rows.map((r) => r.following_id)
  if (ids.length === 0) return []

  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select('id, username')
    .in('id', ids)
  if (profileError) throw profileError

  return profiles.sort((a, b) =>
    (a.username || '').localeCompare(b.username || '')
  )
}

export async function getCounts(userId) {
  const [followers, following] = await Promise.all([
    supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('following_id', userId),
    supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('follower_id', userId),
  ])
  if (followers.error) throw followers.error
  if (following.error) throw following.error
  return { followers: followers.count || 0, following: following.count || 0 }
}

// follower_id fills itself in from the login.
export async function followUser(targetId) {
  const { error } = await supabase
    .from('follows')
    .insert({ following_id: targetId })
  if (error) throw error
}

export async function unfollowUser(myId, targetId) {
  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', myId)
    .eq('following_id', targetId)
  if (error) throw error
}

// Basic facts about the PUBLIC places of several users at once.
// (Supabase returns at most 1000 rows per request, plenty for now.)
export async function getPublicPlaceSummaries(userIds) {
  if (userIds.length === 0) return []
  const { data, error } = await supabase
    .from('places')
    .select('user_id, lat, lng, country_code, created_at')
    .in('user_id', userIds)
    .eq('is_public', true)
  if (error) throw error
  return data
}