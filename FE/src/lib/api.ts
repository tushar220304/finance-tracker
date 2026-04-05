const API_BASE = '/api'

function getToken() {
  return localStorage.getItem('access_token')
}

function setTokens(access: string, refresh: string) {
  localStorage.setItem('access_token', access)
  localStorage.setItem('refresh_token', refresh)
}

function clearTokens() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
}

async function refreshAccessToken(): Promise<boolean> {
  const refresh = localStorage.getItem('refresh_token')
  if (!refresh) return false
  try {
    const res = await fetch(`${API_BASE}/accounts/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    })
    if (res.ok) {
      const data = await res.json()
      setTokens(data.access_token, data.refresh_token)
      return true
    }
  } catch {}
  return false
}

export async function api(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let res = await fetch(`${API_BASE}${url}`, { ...options, headers })

  if (res.status === 401) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      headers['Authorization'] = `Bearer ${getToken()}`
      res = await fetch(`${API_BASE}${url}`, { ...options, headers })
    } else {
      clearTokens()
      window.location.href = '/login'
    }
  }

  return res
}

export async function login(username: string, password: string) {
  const res = await fetch(`${API_BASE}/accounts/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  const data = await res.json()
  if (res.ok) {
    setTokens(data.access_token, data.refresh_token)
  }
  return { ok: res.ok, data }
}

export async function register(username: string, email: string, password: string) {
  const res = await fetch(`${API_BASE}/accounts/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  })
  const data = await res.json()
  if (res.ok) {
    setTokens(data.access_token, data.refresh_token)
  }
  return { ok: res.ok, data }
}

export function logout() {
  clearTokens()
  window.location.href = '/login'
}

export function isLoggedIn() {
  return !!getToken()
}
