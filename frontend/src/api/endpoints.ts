import { request } from './client'
import type {
  AuthResponse,
  Category,
  ConfirmationSummary,
  CreateOccurrenceInput,
  Dashboard,
  HistoryEntry,
  ListParams,
  MapPoint,
  MyConfirmation,
  Occurrence,
  OccurrenceDetail,
  OccurrenceStatus,
  Paginated,
  User,
  ValidationDecision,
  ValidationSummary,
} from './types'

function qs(params: object): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

const enc = encodeURIComponent

// auth
export const login = (email: string, password: string) =>
  request<AuthResponse>('POST', '/auth/login', { body: { email, password } })
export const register = (name: string, email: string, password: string) =>
  request<AuthResponse>('POST', '/auth/register', { body: { name, email, password } })
export const me = () => request<User>('GET', '/auth/me', { auth: true })

// categories
export const listCategories = () => request<Category[]>('GET', '/categories')

// occurrences
export const listOccurrences = (params: ListParams = {}) =>
  request<Paginated<Occurrence>>('GET', `/occurrences${qs(params)}`)
export const getMap = (params: { category?: string; status?: string } = {}) =>
  request<MapPoint[]>('GET', `/occurrences/map${qs(params)}`)
export const getOccurrence = (id: string) => request<OccurrenceDetail>('GET', `/occurrences/${enc(id)}`)
export const getHistory = (id: string) => request<HistoryEntry[]>('GET', `/occurrences/${enc(id)}/history`)
export const createOccurrence = (input: CreateOccurrenceInput) =>
  request<Occurrence>('POST', '/occurrences', { body: input, auth: true })

// confirmations
export const getConfirmations = (id: string) =>
  request<ConfirmationSummary>('GET', `/occurrences/${enc(id)}/confirmations`, { auth: true })
export const confirm = (id: string) =>
  request<{ message: string; confirmationCount: number }>('POST', `/occurrences/${enc(id)}/confirmations`, { auth: true })

// validations
export const getValidations = (id: string) =>
  request<ValidationSummary>('GET', `/occurrences/${enc(id)}/validations`, { auth: true })
export const vote = (id: string, decision: ValidationDecision, justification?: string) =>
  request<{ message: string; occurrenceStatus: OccurrenceStatus }>('POST', `/occurrences/${enc(id)}/validations`, {
    body: { decision, justification },
    auth: true,
  })

// users
export const myOccurrences = () => request<Occurrence[]>('GET', '/users/me/occurrences', { auth: true })
export const myConfirmations = () => request<MyConfirmation[]>('GET', '/users/me/confirmations', { auth: true })

// uploads
export const uploadImage = (file: Blob, filename = 'foto.jpg') => {
  const form = new FormData()
  form.append('image', file, filename)
  return request<{ url: string }>('POST', '/uploads', { form, auth: true })
}

// admin
export const getDashboard = () => request<Dashboard>('GET', '/admin/dashboard', { auth: true })
export const adminListOccurrences = (params: ListParams = {}) =>
  request<Paginated<Occurrence>>('GET', `/admin/occurrences${qs(params)}`, { auth: true })
export const updateStatus = (id: string, status: OccurrenceStatus, description: string) =>
  request<Occurrence>('PATCH', `/admin/occurrences/${enc(id)}/status`, { body: { status, description }, auth: true })
export const registerResolution = (id: string, description: string, evidenceImageUrl?: string) =>
  request<{ resolutionId: string; occurrenceStatus: OccurrenceStatus }>('POST', `/admin/occurrences/${enc(id)}/resolution`, {
    body: { description, evidenceImageUrl },
    auth: true,
  })
