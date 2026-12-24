import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Login from './Login'
import Home from './Home'

export default function App() {
  // undefined = still checking, null = logged out, object = logged in
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return null
  return session ? <Home key={session.user.id} /> : <Login />
}
