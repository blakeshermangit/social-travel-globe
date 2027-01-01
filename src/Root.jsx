import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import { getProfile } from './profileApi'
import AuthScreen from './AuthScreen'
import UsernameScreen from './UsernameScreen'
import App from './App'

function Root() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })

    return () => subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id

  // Load the profile whenever the logged-in user changes.
  useEffect(() => {
    if (!userId) return
    getProfile(userId).then(setProfile).catch(console.error)
  }, [userId])

  if (loading) return <div className="auth-screen">Loading...</div>
  if (!session) return <AuthScreen />

  // Wait until the profile that matches the current user has loaded.
  if (!profile || profile.id !== userId) {
    return <div className="auth-screen">Loading...</div>
  }

  if (!profile.username) {
    return <UsernameScreen userId={userId} onDone={setProfile} />
  }

  return (
    <App
      key={userId}
      user={session.user}
      profile={profile}
      onSignOut={() => supabase.auth.signOut()}
    />
  )
}

export default Root