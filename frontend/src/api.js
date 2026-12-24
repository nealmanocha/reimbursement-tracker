// The only file that talks to the FastAPI backend.
import { supabase } from './supabase'

const API_URL = import.meta.env.VITE_API_URL

async function call(method, path, body) {
  // Get the current login token. Supabase renews it when it expires.
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    // No response at all: the server is off, or CORS blocked the call.
    throw new Error("Can't reach the server. Check that the backend is running, then try again.")
  }

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    // FastAPI puts HTTPException messages in "detail".
    const detail = typeof result?.detail === 'string' ? result.detail : 'Something in that request was not valid.'
    throw new Error(`${detail} (${response.status} from ${method} ${path})`)
  }
  return result
}

export const getMe = () => call('GET', '/me')
export const getRequests = () => call('GET', '/requests')
export const createRequest = (request) => call('POST', '/requests', request)
export const updateStatus = (id, status) => call('PATCH', `/requests/${id}`, { status })
