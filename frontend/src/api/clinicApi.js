import axios from 'axios'

// Central helper for talking to the Kigali Clinic backend with Axios.
// Requests go to "/api/..." on the Vite dev server, which proxies them to
// http://localhost:8082 (see vite.config.js), so no CORS setup is needed.
export const api = axios.create({
  baseURL: '/api',
})

// Error thrown for any failed request. `status` is the HTTP status code,
// or 0 when the backend could not be reached at all.
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const UNREACHABLE_MESSAGE =
  'Cannot reach the clinic server. Make sure the backend is running on port 8082.'

// Turn an Axios error into a readable message.
// The backend answers errors either as plain text (e.g. "Patient not found")
// or as Spring's default JSON ({ status, error, path, ... }).
function toApiError(err) {
  if (!err.response) return new ApiError(UNREACHABLE_MESSAGE, 0)

  const { status, data } = err.response
  if (typeof data === 'string' && data.trim()) return new ApiError(data, status)
  if (data && typeof data === 'object') {
    if (data.message) return new ApiError(data.message, status)
    if (data.error) return new ApiError(`${data.error} (HTTP ${status})`, status)
  }
  // When the backend is down, the Vite proxy itself answers with an empty 5xx.
  if (status >= 500) return new ApiError(UNREACHABLE_MESSAGE, status)
  return new ApiError(`Request failed with HTTP ${status}`, status)
}

// Generic request used by every API call. Pass `data` for POST/PUT requests
// and `signal` (from an AbortController) to cancel a request.
// Cancelled requests are re-thrown unchanged so callers can ignore them.
export async function apiRequest(method, path, { data, signal } = {}) {
  try {
    const response = await api.request({ method, url: path, data, signal })
    return response.data
  } catch (err) {
    if (axios.isCancel(err)) throw err
    throw toApiError(err)
  }
}

export function apiGet(path, options) {
  return apiRequest('get', path, options)
}

export function apiPost(path, data, options) {
  return apiRequest('post', path, { ...options, data })
}

// ---- Patients ----
// GET /api/patients/all -> [{ id, firstName, lastName, dateOfBirth, ssNumber }]
export function getPatients(options) {
  return apiGet('/patients/all', options)
}

// ---- Offices ----
// POST /api/office/save with { name, officeNumber } -> "Office saved successfully"
export function saveOffice(office) {
  return apiPost('/office/save', office)
}

// GET /api/office/all -> [{ id, name, officeNumber }]
export function getOffices(options) {
  return apiGet('/office/all', options)
}

// GET /api/office/free -> offices not assigned to any doctor [{ id, name, officeNumber }]
export function getFreeOffices(options) {
  return apiGet('/office/free', options)
}

// PUT /api/office/{id} with { name, officeNumber } -> "Office updated successfully" (404 "Office not found")
export function updateOffice(id, office) {
  return apiRequest('put', `/office/${id}`, { data: office })
}

// DELETE /api/office/{id} -> "Office deleted successfully" (404 "Office not found")
export function deleteOffice(id) {
  return apiRequest('delete', `/office/${id}`)
}

// The backend sends dates as UTC timestamps (e.g. "1995-02-19T22:00:00.000Z"
// for 20 Feb 1995 in Kigali). Formatting in local time shows the right day;
// cutting the string to "yyyy-MM-dd" would show the day before.
export function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString()
}
