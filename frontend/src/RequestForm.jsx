import { useRef, useState } from 'react'
import { createRequest, extractReceipt } from './api'
import { today } from './format'

export default function RequestForm({ onSaved, onCancel }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [note, setNote] = useState('')
  const formRef = useRef(null)

  async function handlePhoto(event) {
    const file = event.target.files[0]
    event.target.value = '' // lets you pick the same photo again
    if (!file) return
    setScanning(true)
    setError('')
    setNote('')
    try {
      const receipt = await extractReceipt(file)
      const fill = (name, value) => {
        formRef.current.querySelector(`[name="${name}"]`).value = value
      }
      // Gemini sends null for anything it couldn't read. Leave those alone.
      if (receipt.merchant) fill('item', receipt.merchant)
      if (receipt.total) fill('amount', Number(receipt.total).toFixed(2))
      if (receipt.purchase_date) fill('purchase_date', receipt.purchase_date)

      const missing = [
        !receipt.merchant && 'store',
        !receipt.total && 'total',
        !receipt.purchase_date && 'date',
      ].filter(Boolean)
      setNote(missing.length
        ? `Couldn't read the ${missing.join(' or ')}. Fill that in and check the rest.`
        : 'Filled in from your receipt. Check it before you send.')
    } catch (problem) {
      setError(problem.message)
    }
    setScanning(false)
  }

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
    <form className="new-request" onSubmit={handleSubmit} ref={formRef}>
      <label className={scanning ? 'scan busy' : 'scan'}>
        {scanning ? 'Reading your receipt' : 'Scan a receipt'}
        <input type="file" accept="image/*" onChange={handlePhoto} disabled={scanning} />
      </label>
      {note && <p role="status">{note}</p>}
      <label>
        What did you buy?
        <input name="item" required />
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
        <button className="primary" disabled={busy || scanning}>{busy ? 'Sending' : 'Send to Dad'}</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
