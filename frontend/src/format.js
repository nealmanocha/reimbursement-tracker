export const money = (amount) =>
  Number(amount).toLocaleString('en-US', { style: 'currency', currency: 'USD' })

// "T00:00" keeps the date in local time, so it never slips back a day.
export const shortDate = (isoDate) =>
  new Date(`${isoDate}T00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD

export const total = (requests) =>
  requests.reduce((sum, request) => sum + Math.round(Number(request.amount) * 100), 0) / 100
