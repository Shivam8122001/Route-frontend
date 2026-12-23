const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const TOKEN_STORAGE_KEY = 'routelog_auth_token';

let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function authHeaders(extra = {}) {
  const token = getStoredToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

async function apiRequest(url, options = {}, { skipAuthRedirect = false } = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    credentials: 'include',
    ...options,
    headers: authHeaders(options.headers || {})
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !skipAuthRedirect) {
    setStoredToken('');
    if (onUnauthorizedHandler) onUnauthorizedHandler();
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function login(email, password) {
  const data = await apiRequest(
    '/api/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    },
    { skipAuthRedirect: true }
  );
  if (data.token) setStoredToken(data.token);
  return data;
}

export async function checkAuth() {
  return apiRequest('/api/auth/me', {}, { skipAuthRedirect: true });
}

export async function logout() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' }, { skipAuthRedirect: true });
  } finally {
    setStoredToken('');
  }
}

export async function fetchCompanies() {
  return apiRequest('/api/companies');
}

export async function addCompany(name) {
  return apiRequest('/api/companies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
}

export async function fetchTrips(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiRequest(`/api/trips${qs ? `?${qs}` : ''}`);
}

export async function createTrip(formData) {
  return apiRequest('/api/trips', {
    method: 'POST',
    body: formData
  });
}

export async function updateTrip(id, formData) {
  return apiRequest(`/api/trips/${id}`, {
    method: 'PUT',
    body: formData
  });
}

export async function deleteTrip(id) {
  return apiRequest(`/api/trips/${id}`, {
    method: 'DELETE'
  });
}

export async function fetchReport(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiRequest(`/api/report${qs ? `?${qs}` : ''}`);
}

export function getCsvExportUrl(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return `${API_BASE}/api/report/csv${qs ? `?${qs}` : ''}`;
}

export function resolveFileUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_BASE}${url}`;
}
