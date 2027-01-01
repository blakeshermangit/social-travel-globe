import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import AuthScreen from './AuthScreen'
import App from './App'

function Root() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Are we already logged in from an earlier visit?
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    // Hear about later logins and logouts.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) return <div className="auth-screen">Loading...</div>
  if (!session) return <AuthScreen />

  return (
    <App user={session.user} onSignOut={() => supabase.auth.signOut()} />
  )
}

export default Root