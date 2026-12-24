import { useState } from 'react'
import { supabase } from './supabase'

export default function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault() // stop the browser from reloading the page
    const form = new FormData(event.target)
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({
      email: form.get('email'),
      password: form.get('password'),
    })
    if (error) setError(error.message)
    setBusy(false)
    // On success, App.jsx notices the new session and shows the main screen.
  }

  return (
    <main className="login">
      <h1>Reimbursements</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Logging in' : 'Log in'}</button>
      </form>
    </main>
  )
}
