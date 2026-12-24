import { useState } from 'react'
import { createRequest } from './api'
import { today } from './format'

export default function RequestForm({ onSaved, onCancel }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.target)
    setBusy(true)
    setError('')
    try {
      // These four names match the RequestCreate class in main.py.
      await createRequest({
        item: form.get('item').trim(),
        amount: form.get('amount'),
        purchase_date: form.get('purchase_date'),
        description: form.get('description').trim() || null,
      })
      onSaved()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return (
    <form className="new-request" onSubmit={handleSubmit}>
      <label>
        What did you buy?
        <input name="item" required autoFocus />
      </label>
      <div className="pair">
        <label>
          Amount
          <input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="0.00" required />
        </label>
        <label>
          Date
          <input name="purchase_date" type="date" defaultValue={today()} max={today()} required />
        </label>
      </div>
      <label>
        Reason (optional)
        <input name="description" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" disabled={busy}>{busy ? 'Sending' : 'Send to Dad'}</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
