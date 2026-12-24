import { useState } from 'react'
import { updateStatus } from './api'
import { money, shortDate } from './format'

export default function RequestRow({ request, isApprover, onChanged }) {
  // Paid and declined can't be undone, so the first tap only asks.
  const [choice, setChoice] = useState(null) // null, 'paid' or 'declined'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      await updateStatus(request.id, choice)
      onChanged()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  const details = [isApprover && request.submitted_by_name, shortDate(request.purchase_date)]
    .filter(Boolean)
    .join(', ')

  return (
    <li className={request.status}>
      <div className="line">
        <div>
          <p className="item">{request.item}</p>
          <p className="details">{details}</p>
          {request.description && <p className="details">{request.description}</p>}
        </div>
        <div className="figure">
          <p className="amount">{money(request.amount)}</p>
          {request.status !== 'pending' && <p className="status">{request.status}</p>}
        </div>
      </div>

      {isApprover && request.status === 'pending' && (
        choice === null ? (
          <div className="actions">
            <button className="primary" onClick={() => setChoice('paid')}>Mark paid</button>
            <button onClick={() => setChoice('declined')}>Decline</button>
          </div>
        ) : (
          <div className="confirm">
            <p>{choice === 'paid' ? `Did you send the ${money(request.amount)}?` : 'Decline this request?'} This can't be undone.</p>
            <div className="actions">
              <button className="primary" disabled={busy} onClick={confirm}>
                {choice === 'paid' ? 'Yes, mark paid' : 'Yes, decline'}
              </button>
              <button disabled={busy} onClick={() => setChoice(null)}>Go back</button>
            </div>
          </div>
        )
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </li>
  )
}
