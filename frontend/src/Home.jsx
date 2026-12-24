import { useCallback, useEffect, useState } from 'react'
import { getMe, getRequests } from './api'
import { money, total } from './format'
import { supabase } from './supabase'
import RequestForm from './RequestForm'
import RequestRow from './RequestRow'

export default function Home() {
  const [me, setMe] = useState(null)
  const [requests, setRequests] = useState([])
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [user, list] = await Promise.all([getMe(), getRequests()])
      setMe(user)
      setRequests(list)
      setError('')
    } catch (problem) {
      setError(problem.message)
    }
  }, [])

  // Load on open, and again whenever the app comes back to the front.
  useEffect(() => {
    load()
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  const logOut = <button className="quiet" onClick={() => supabase.auth.signOut({ scope: 'local' })}>Log out</button>

  if (!me) {
    return (
      <main>
        <header><span>Reimbursements</span>{logOut}</header>
        {error ? (
          <>
            <p className="error" role="alert">{error}</p>
            <button onClick={load}>Try again</button>
          </>
        ) : <p className="empty">Loading</p>}
      </main>
    )
  }

  // This only decides what to SHOW. The backend decides what is ALLOWED.
  const isApprover = me.role === 'approver'
  const pending = requests.filter((request) => request.status === 'pending')
  const settled = requests.filter((request) => request.status !== 'pending')

  const rows = (list) => (
    <ul>
      {list.map((request) => (
        <RequestRow key={request.id} request={request} isApprover={isApprover} onChanged={load} />
      ))}
    </ul>
  )

  return (
    <main>
      <header><span>{me.name}</span>{logOut}</header>

      <section className="balance">
        <h1>{isApprover ? 'Waiting on you' : 'Waiting on Dad'}</h1>
        <p>{money(total(pending))}</p>
      </section>

      {error && <p className="error" role="alert">{error}</p>}

      {!isApprover && (adding ? (
        <RequestForm onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); load() }} />
      ) : (
        <button className="primary wide" onClick={() => setAdding(true)}>Add a purchase</button>
      ))}

      <section>
        <h2>Pending</h2>
        {pending.length ? rows(pending) : (
          <p className="empty">{isApprover ? 'Nothing to review.' : 'Nothing pending. Add a purchase when you have one.'}</p>
        )}
      </section>

      {settled.length > 0 && (
        <section>
          <h2>Settled</h2>
          {rows(settled)}
        </section>
      )}
    </main>
  )
}
